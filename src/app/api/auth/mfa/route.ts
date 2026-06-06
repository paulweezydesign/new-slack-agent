import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/authOptions';
import { mfaService } from '@/lib/security/mfa';
import { rateLimiter } from '@/lib/security/rateLimiter';
import { auditLogger } from '@/lib/security/auditLogger';
import type { AuditContext } from '@/lib/security/auditLogger';

function mfaAuditContext(request: NextRequest, userId: string): AuditContext {
  const forwarded = request.headers.get('x-forwarded-for');
  const firstForwarded = forwarded?.split(',')[0];
  const ip =
    firstForwarded?.trim() ||
    request.headers.get('x-real-ip') ||
    '127.0.0.1';
  return {
    userId,
    ipAddress: ip,
    userAgent: request.headers.get('user-agent') || 'unknown',
    method: request.method,
    endpoint: request.nextUrl.pathname,
  };
}

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);

    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const status = await mfaService.getMFAStatus(session.user.id);

    return NextResponse.json(status);
  } catch (error) {
    console.error('MFA status error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const rateLimitResult = await rateLimiter.checkNamedLimit(
      request,
      'mfa-setup',
      5,
      300 * 1000
    );
    if (!rateLimitResult.success) {
      return NextResponse.json({ error: 'Rate limit exceeded' }, { status: 429 });
    }

    const session = await getServerSession(authOptions);

    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { action, ...data } = await request.json();
    const ctx = () => mfaAuditContext(request, session.user.id);

    switch (action) {
      case 'setup-totp': {
        const setupResult = await mfaService.setupTOTP(session.user.id, 'DevAgency');

        await auditLogger.logEvent(ctx(), {
          eventType: 'data_created',
          category: 'authentication',
          description: 'MFA TOTP setup initiated',
          metadata: { method: 'totp', mfaAction: 'setup_initiated' },
        });

        return NextResponse.json({
          secret: setupResult.secret,
          qrCodeUrl: setupResult.qrCodeUrl,
          backupCodes: setupResult.backupCodes,
        });
      }

      case 'verify-totp-setup': {
        const { token } = data;
        if (!token) {
          return NextResponse.json({ error: 'Token required' }, { status: 400 });
        }

        const verificationResult = await mfaService.verifyTOTPSetup(session.user.id, token);

        if (verificationResult) {
          await auditLogger.logEvent(ctx(), {
            eventType: 'mfa_enabled',
            category: 'authentication',
            description: 'MFA TOTP enrollment completed',
            metadata: { method: 'totp' },
          });
        }

        return NextResponse.json({ success: verificationResult });
      }

      case 'send-sms-challenge': {
        const { phoneNumber } = data;
        if (!phoneNumber) {
          return NextResponse.json({ error: 'Phone number required' }, { status: 400 });
        }

        const smsChallenge = await mfaService.sendSMSChallenge(session.user.id, phoneNumber);

        await auditLogger.logEvent(ctx(), {
          eventType: 'data_created',
          category: 'authentication',
          description: 'MFA SMS challenge sent',
          metadata: {
            method: 'sms',
            phoneMasked: phoneNumber.replace(/\d(?=\d{4})/g, '*'),
          },
        });

        return NextResponse.json({
          challengeId: smsChallenge.challengeId,
          identifier: smsChallenge.identifier,
          expiresAt: smsChallenge.expiresAt,
        });
      }

      case 'send-email-challenge': {
        const { email } = data;
        if (!email) {
          return NextResponse.json({ error: 'Email required' }, { status: 400 });
        }

        const emailChallenge = await mfaService.sendEmailChallenge(session.user.id, email);

        await auditLogger.logEvent(ctx(), {
          eventType: 'data_created',
          category: 'authentication',
          description: 'MFA email challenge sent',
          metadata: {
            method: 'email',
            emailMasked: email.replace(/(.{2})(.*)(@.*)/, '$1***$3'),
          },
        });

        return NextResponse.json({
          challengeId: emailChallenge.challengeId,
          identifier: emailChallenge.identifier,
          expiresAt: emailChallenge.expiresAt,
        });
      }

      case 'verify-mfa': {
        const { token: verifyToken, method, challengeId } = data;
        if (!verifyToken || !method) {
          return NextResponse.json({ error: 'Token and method required' }, { status: 400 });
        }

        const mfaVerification = await mfaService.verifyMFA(
          session.user.id,
          verifyToken,
          method,
          challengeId
        );

        await auditLogger.logEvent(ctx(), {
          eventType: mfaVerification.isValid ? 'access_granted' : 'mfa_verification_failed',
          category: mfaVerification.isValid ? 'authorization' : 'authentication',
          description: mfaVerification.isValid
            ? 'MFA verification succeeded'
            : 'MFA verification failed',
          metadata: { method, challengeId },
        });

        return NextResponse.json(mfaVerification);
      }

      case 'disable-mfa': {
        const disableResult = await mfaService.disableMFA(session.user.id);

        await auditLogger.logEvent(ctx(), {
          eventType: 'mfa_disabled',
          category: 'authentication',
          description: 'MFA disabled for user',
          metadata: {},
        });

        return NextResponse.json({ success: disableResult });
      }

      case 'regenerate-backup-codes': {
        const newBackupCodes = await mfaService.regenerateBackupCodes(session.user.id);

        await auditLogger.logEvent(ctx(), {
          eventType: 'system_config_changed',
          category: 'security',
          description: 'MFA backup codes regenerated',
          metadata: { mfaAction: 'backup_codes_regenerated' },
        });

        return NextResponse.json({ backupCodes: newBackupCodes });
      }

      default:
        return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
    }
  } catch (error) {
    console.error('MFA API error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
