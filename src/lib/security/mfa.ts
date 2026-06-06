// @ts-nocheck
import crypto from 'crypto';
import { authenticator } from 'otplib';
import QRCode from 'qrcode';
import { User, IUser } from '@/lib/models/User';
import { encryptData, decryptData, generateSecureToken } from '@/lib/encryption';
import connectToDatabase from '@/lib/mongodb';

export type MFAMethod = 'sms' | 'totp' | 'email' | 'backup_codes';

export interface MFASecret {
  secret: string;
  backupCodes: string[];
  qrCodeUrl?: string;
}

export interface MFAChallenge {
  challengeId: string;
  method: MFAMethod;
  identifier: string; // phone number, email, etc.
  expiresAt: Date;
  attempts: number;
  maxAttempts: number;
}

export interface MFAVerification {
  isValid: boolean;
  method: MFAMethod;
  remainingBackupCodes?: number;
  error?: string;
}

export interface SMSProvider {
  sendSMS(to: string, message: string): Promise<boolean>;
}

export interface EmailProvider {
  sendEmail(to: string, subject: string, message: string): Promise<boolean>;
}

/**
 * Multi-Factor Authentication Service
 */
class MFAService {
  private readonly totpWindow = 2; // Allow 2 windows (30s each) for TOTP
  private readonly smsCodeLength = 6;
  private readonly emailCodeLength = 8;
  private readonly backupCodeLength = 12;
  private readonly backupCodeCount = 10;
  private readonly challengeExpiryMinutes = 10;
  private readonly maxAttempts = 3;

  constructor(
    private smsProvider?: SMSProvider,
    private emailProvider?: EmailProvider
  ) {}

  /**
   * Setup TOTP for user
   */
  async setupTOTP(userId: string, appName: string = 'DevAgency'): Promise<MFASecret> {
    await connectToDatabase();
    
    const user = await User.findById(userId);
    if (!user) {
      throw new Error('User not found');
    }

    // Generate secret
    const secret = authenticator.generateSecret();
    
    // Generate backup codes
    const backupCodes = this.generateBackupCodes();
    
    // Create QR code URL
    const qrCodeUrl = await this.generateQRCode(user.email, secret, appName);
    
    // Encrypt and store secret
    const encryptedSecret = encryptData(secret);
    const encryptedBackupCodes = backupCodes.map(code => encryptData(code));
    
    // Update user with MFA settings (don't activate until verified)
    await User.findByIdAndUpdate(userId, {
      $set: {
        'mfa.totpSecret': encryptedSecret,
        'mfa.backupCodes': encryptedBackupCodes,
        'mfa.setupCompleted': false,
        'mfa.enabled': false,
      }
    });

    return {
      secret,
      backupCodes,
      qrCodeUrl,
    };
  }

  /**
   * Verify TOTP setup and activate MFA
   */
  async verifyTOTPSetup(userId: string, token: string): Promise<boolean> {
    await connectToDatabase();
    
    const user = await User.findById(userId).select('+mfa.totpSecret');
    if (!user || !user.mfa?.totpSecret) {
      throw new Error('TOTP not set up for this user');
    }

    try {
      // Decrypt secret
      const secret = decryptData(user.mfa.totpSecret);
      
      // Verify token
      const isValid = authenticator.verify({
        token,
        secret,
        window: this.totpWindow,
      });

      if (isValid) {
        // Activate MFA
        await User.findByIdAndUpdate(userId, {
          $set: {
            'mfa.enabled': true,
            'mfa.setupCompleted': true,
            'mfa.methods': ['totp'],
            'mfa.primaryMethod': 'totp',
          }
        });
        
        return true;
      }
      
      return false;
    } catch (error) {
      console.error('TOTP verification error:', error);
      return false;
    }
  }

  /**
   * Send SMS challenge
   */
  async sendSMSChallenge(userId: string, phoneNumber: string): Promise<MFAChallenge> {
    if (!this.smsProvider) {
      throw new Error('SMS provider not configured');
    }

    const code = this.generateNumericCode(this.smsCodeLength);
    const challengeId = generateSecureToken(16);
    const expiresAt = new Date(Date.now() + this.challengeExpiryMinutes * 60000);

    // Store challenge
    await this.storeChallenge(challengeId, {
      userId,
      method: 'sms',
      code,
      identifier: phoneNumber,
      expiresAt,
      attempts: 0,
      maxAttempts: this.maxAttempts,
    });

    // Send SMS
    const message = `Your DevAgency verification code is: ${code}. This code expires in ${this.challengeExpiryMinutes} minutes.`;
    const sent = await this.smsProvider.sendSMS(phoneNumber, message);
    
    if (!sent) {
      throw new Error('Failed to send SMS');
    }

    return {
      challengeId,
      method: 'sms',
      identifier: this.maskPhoneNumber(phoneNumber),
      expiresAt,
      attempts: 0,
      maxAttempts: this.maxAttempts,
    };
  }

  /**
   * Send email challenge
   */
  async sendEmailChallenge(userId: string, email: string): Promise<MFAChallenge> {
    if (!this.emailProvider) {
      throw new Error('Email provider not configured');
    }

    const code = this.generateAlphanumericCode(this.emailCodeLength);
    const challengeId = generateSecureToken(16);
    const expiresAt = new Date(Date.now() + this.challengeExpiryMinutes * 60000);

    // Store challenge
    await this.storeChallenge(challengeId, {
      userId,
      method: 'email',
      code,
      identifier: email,
      expiresAt,
      attempts: 0,
      maxAttempts: this.maxAttempts,
    });

    // Send email
    const subject = 'DevAgency - Verification Code';
    const message = `
      <h2>Verification Code</h2>
      <p>Your verification code is: <strong style="font-size: 24px; color: #007bff;">${code}</strong></p>
      <p>This code expires in ${this.challengeExpiryMinutes} minutes.</p>
      <p>If you didn't request this code, please ignore this email.</p>
    `;
    
    const sent = await this.emailProvider.sendEmail(email, subject, message);
    
    if (!sent) {
      throw new Error('Failed to send email');
    }

    return {
      challengeId,
      method: 'email',
      identifier: this.maskEmail(email),
      expiresAt,
      attempts: 0,
      maxAttempts: this.maxAttempts,
    };
  }

  /**
   * Verify MFA token/code
   */
  async verifyMFA(
    userId: string,
    token: string,
    method: MFAMethod,
    challengeId?: string
  ): Promise<MFAVerification> {
    await connectToDatabase();
    
    const user = await User.findById(userId).select('+mfa');
    if (!user) {
      return { isValid: false, method, error: 'User not found' };
    }

    try {
      switch (method) {
        case 'totp':
          return await this.verifyTOTP(user, token);
        
        case 'sms':
        case 'email':
          if (!challengeId) {
            return { isValid: false, method, error: 'Challenge ID required' };
          }
          return await this.verifyChallengeCode(challengeId, token, method);
        
        case 'backup_codes':
          return await this.verifyBackupCode(user, token);
        
        default:
          return { isValid: false, method, error: 'Invalid MFA method' };
      }
    } catch (error) {
      console.error('MFA verification error:', error);
      return { isValid: false, method, error: 'Verification failed' };
    }
  }

  /**
   * Get available MFA methods for user
   */
  async getAvailableMethods(userId: string): Promise<MFAMethod[]> {
    await connectToDatabase();
    
    const user = await User.findById(userId);
    if (!user || !user.mfa?.enabled) {
      return [];
    }

    return user.mfa.methods || [];
  }

  /**
   * Disable MFA for user
   */
  async disableMFA(userId: string): Promise<boolean> {
    await connectToDatabase();
    
    await User.findByIdAndUpdate(userId, {
      $unset: {
        'mfa.totpSecret': 1,
        'mfa.backupCodes': 1,
      },
      $set: {
        'mfa.enabled': false,
        'mfa.setupCompleted': false,
        'mfa.methods': [],
        'mfa.primaryMethod': null,
      }
    });

    return true;
  }

  /**
   * Generate new backup codes
   */
  async regenerateBackupCodes(userId: string): Promise<string[]> {
    await connectToDatabase();
    
    const user = await User.findById(userId);
    if (!user || !user.mfa?.enabled) {
      throw new Error('MFA not enabled for this user');
    }

    const backupCodes = this.generateBackupCodes();
    const encryptedBackupCodes = backupCodes.map(code => encryptData(code));

    await User.findByIdAndUpdate(userId, {
      $set: {
        'mfa.backupCodes': encryptedBackupCodes,
      }
    });

    return backupCodes;
  }

  /**
   * Check if user has MFA enabled
   */
  async isMFAEnabled(userId: string): Promise<boolean> {
    await connectToDatabase();
    
    const user = await User.findById(userId);
    return user?.mfa?.enabled || false;
  }

  /**
   * Get MFA status for user
   */
  async getMFAStatus(userId: string): Promise<{
    enabled: boolean;
    methods: MFAMethod[];
    primaryMethod?: MFAMethod;
    setupCompleted: boolean;
    backupCodesRemaining: number;
  }> {
    await connectToDatabase();
    
    const user = await User.findById(userId).select('+mfa.backupCodes');
    
    if (!user) {
      throw new Error('User not found');
    }

    const mfa = user.mfa || {};
    let backupCodesRemaining = 0;

    if (mfa.backupCodes) {
      backupCodesRemaining = mfa.backupCodes.filter((code: any) => code !== null).length;
    }

    return {
      enabled: mfa.enabled || false,
      methods: mfa.methods || [],
      primaryMethod: mfa.primaryMethod,
      setupCompleted: mfa.setupCompleted || false,
      backupCodesRemaining,
    };
  }

  // Private methods

  private async verifyTOTP(user: IUser, token: string): Promise<MFAVerification> {
    if (!user.mfa?.totpSecret) {
      return { isValid: false, method: 'totp', error: 'TOTP not set up' };
    }

    try {
      const secret = decryptData(user.mfa.totpSecret);
      const isValid = authenticator.verify({
        token,
        secret,
        window: this.totpWindow,
      });

      return { isValid, method: 'totp' };
    } catch (error) {
      return { isValid: false, method: 'totp', error: 'Invalid token' };
    }
  }

  private async verifyChallengeCode(
    challengeId: string,
    code: string,
    method: MFAMethod
  ): Promise<MFAVerification> {
    const challenge = await this.getChallenge(challengeId);
    
    if (!challenge) {
      return { isValid: false, method, error: 'Invalid challenge' };
    }

    if (challenge.expiresAt < new Date()) {
      await this.deleteChallenge(challengeId);
      return { isValid: false, method, error: 'Code expired' };
    }

    if (challenge.attempts >= challenge.maxAttempts) {
      await this.deleteChallenge(challengeId);
      return { isValid: false, method, error: 'Too many attempts' };
    }

    // Increment attempts
    await this.incrementChallengeAttempts(challengeId);

    const isValid = challenge.code === code;
    
    if (isValid) {
      await this.deleteChallenge(challengeId);
    }

    return { isValid, method };
  }

  private async verifyBackupCode(user: IUser, code: string): Promise<MFAVerification> {
    if (!user.mfa?.backupCodes) {
      return { isValid: false, method: 'backup_codes', error: 'No backup codes available' };
    }

    try {
      let codeIndex = -1;
      let isValid = false;

      // Check each backup code
      for (let i = 0; i < user.mfa.backupCodes.length; i++) {
        const encryptedCode = user.mfa.backupCodes[i];
        if (encryptedCode) {
          const decryptedCode = decryptData(encryptedCode);
          if (decryptedCode === code) {
            codeIndex = i;
            isValid = true;
            break;
          }
        }
      }

      if (isValid && codeIndex >= 0) {
        // Mark backup code as used (set to null)
        const updatedCodes = [...user.mfa.backupCodes];
        updatedCodes[codeIndex] = null;

        await User.findByIdAndUpdate(user._id, {
          $set: {
            'mfa.backupCodes': updatedCodes,
          }
        });

        const remainingCodes = updatedCodes.filter(code => code !== null).length;
        
        return {
          isValid: true,
          method: 'backup_codes',
          remainingBackupCodes: remainingCodes,
        };
      }

      return { isValid: false, method: 'backup_codes', error: 'Invalid backup code' };
    } catch (error) {
      return { isValid: false, method: 'backup_codes', error: 'Verification failed' };
    }
  }

  private generateBackupCodes(): string[] {
    const codes: string[] = [];
    for (let i = 0; i < this.backupCodeCount; i++) {
      codes.push(this.generateAlphanumericCode(this.backupCodeLength));
    }
    return codes;
  }

  private generateNumericCode(length: number): string {
    const digits = '0123456789';
    let code = '';
    for (let i = 0; i < length; i++) {
      code += digits[crypto.randomInt(0, digits.length)];
    }
    return code;
  }

  private generateAlphanumericCode(length: number): string {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let code = '';
    for (let i = 0; i < length; i++) {
      code += chars[crypto.randomInt(0, chars.length)];
    }
    return code;
  }

  private async generateQRCode(email: string, secret: string, appName: string): Promise<string> {
    const otpUrl = authenticator.keyuri(email, appName, secret);
    return await QRCode.toDataURL(otpUrl);
  }

  private maskPhoneNumber(phoneNumber: string): string {
    if (phoneNumber.length < 4) return phoneNumber;
    return `***-***-${phoneNumber.slice(-4)}`;
  }

  private maskEmail(email: string): string {
    const [username, domain] = email.split('@');
    if (username.length <= 2) return email;
    return `${username.slice(0, 2)}***@${domain}`;
  }

  // Challenge storage methods (in production, use Redis or similar)
  private challenges = new Map<string, any>();

  private async storeChallenge(challengeId: string, challenge: any): Promise<void> {
    this.challenges.set(challengeId, challenge);
    // Set cleanup timeout
    setTimeout(() => {
      this.challenges.delete(challengeId);
    }, this.challengeExpiryMinutes * 60000);
  }

  private async getChallenge(challengeId: string): Promise<any> {
    return this.challenges.get(challengeId);
  }

  private async deleteChallenge(challengeId: string): Promise<void> {
    this.challenges.delete(challengeId);
  }

  private async incrementChallengeAttempts(challengeId: string): Promise<void> {
    const challenge = this.challenges.get(challengeId);
    if (challenge) {
      challenge.attempts += 1;
      this.challenges.set(challengeId, challenge);
    }
  }
}

// Export singleton instance
export const mfaService = new MFAService();

/**
 * MFA Middleware for protecting sensitive operations
 */
export function requireMFA(
  handler: (req: any) => Promise<Response>,
  methods: MFAMethod[] = ['totp', 'backup_codes']
) {
  return async (req: any): Promise<Response> => {
    const user = req.user;
    
    if (!user) {
      return new Response(
        JSON.stringify({ error: 'Authentication required' }),
        { status: 401, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const isMFAEnabled = await mfaService.isMFAEnabled(user.id);
    
    if (!isMFAEnabled) {
      return new Response(
        JSON.stringify({ error: 'MFA required but not set up' }),
        { status: 403, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // Check if MFA verification is present in request
    const mfaToken = req.headers.get('x-mfa-token');
    const mfaMethod = req.headers.get('x-mfa-method') as MFAMethod;
    const challengeId = req.headers.get('x-mfa-challenge-id');

    if (!mfaToken || !mfaMethod || !methods.includes(mfaMethod)) {
      return new Response(
        JSON.stringify({ 
          error: 'MFA verification required',
          availableMethods: await mfaService.getAvailableMethods(user.id)
        }),
        { status: 403, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // Verify MFA
    const verification = await mfaService.verifyMFA(user.id, mfaToken, mfaMethod, challengeId);
    
    if (!verification.isValid) {
      return new Response(
        JSON.stringify({ 
          error: 'MFA verification failed',
          reason: verification.error
        }),
        { status: 403, headers: { 'Content-Type': 'application/json' } }
      );
    }

    // Continue with the protected operation
    return handler(req);
  };
}

export default MFAService;
