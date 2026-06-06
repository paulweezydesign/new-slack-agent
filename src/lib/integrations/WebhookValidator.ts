// Webhook Validator for API Integrations
// Provides secure webhook signature validation and payload verification

import { createHmac, timingSafeEqual } from 'crypto';
import { WebhookPayload } from './types';

interface WebhookValidationConfig {
  secret: string;
  algorithm: 'sha256' | 'sha1' | 'sha512';
  headerName: string;
  headerPrefix?: string;
  timestampTolerance?: number; // seconds
  requireTimestamp?: boolean;
  timestampHeaderName?: string;
}

interface WebhookValidationResult {
  isValid: boolean;
  errors: string[];
  payload?: WebhookPayload;
  timestamp?: Date;
}

export class WebhookValidator {
  private config: WebhookValidationConfig;
  private static defaultConfig: Partial<WebhookValidationConfig> = {
    algorithm: 'sha256',
    headerName: 'x-signature-256',
    headerPrefix: 'sha256=',
    timestampTolerance: 300, // 5 minutes
    requireTimestamp: true,
    timestampHeaderName: 'x-timestamp'
  };

  constructor(secret: string, config: Partial<WebhookValidationConfig> = {}) {
    this.config = {
      ...WebhookValidator.defaultConfig,
      ...config,
      secret
    } as WebhookValidationConfig;
  }

  validate(
    body: string | Buffer,
    signature: string,
    headers: Record<string, string> = {}
  ): WebhookValidationResult {
    const errors: string[] = [];
    
    try {
      // Convert body to buffer if string
      const bodyBuffer = typeof body === 'string' ? Buffer.from(body, 'utf8') : body;
      
      // Validate signature
      const isSignatureValid = this.validateSignature(bodyBuffer, signature);
      if (!isSignatureValid) {
        errors.push('Invalid webhook signature');
      }
      
      // Validate timestamp if required
      let timestamp: Date | undefined;
      if (this.config.requireTimestamp) {
        const timestampValidation = this.validateTimestamp(headers);
        if (!timestampValidation.isValid) {
          errors.push(...timestampValidation.errors);
        } else {
          timestamp = timestampValidation.timestamp;
        }
      }
      
      // Parse payload if validation passes
      let payload: WebhookPayload | undefined;
      if (errors.length === 0) {
        try {
          const parsedBody = JSON.parse(bodyBuffer.toString('utf8'));
          payload = this.constructWebhookPayload(parsedBody, headers, timestamp);
        } catch (parseError) {
          errors.push('Invalid JSON payload');
        }
      }
      
      return {
        isValid: errors.length === 0,
        errors,
        payload,
        timestamp
      };
      
    } catch (error) {
      return {
        isValid: false,
        errors: [`Validation error: ${error instanceof Error ? error.message : 'Unknown error'}`]
      };
    }
  }

  private validateSignature(body: Buffer, signature: string): boolean {
    if (!signature) {
      return false;
    }
    
    try {
      // Remove prefix if present
      const cleanSignature = this.config.headerPrefix 
        ? signature.replace(this.config.headerPrefix, '')
        : signature;
      
      // Generate expected signature
      const expectedSignature = this.generateSignature(body);
      
      // Use timing-safe comparison
      return this.timingSafeEqual(
        Buffer.from(cleanSignature, 'hex'),
        Buffer.from(expectedSignature, 'hex')
      );
      
    } catch (error) {
      return false;
    }
  }

  private validateTimestamp(headers: Record<string, string>): {
    isValid: boolean;
    errors: string[];
    timestamp?: Date;
  } {
    const timestampHeader = headers[this.config.timestampHeaderName!];
    
    if (!timestampHeader) {
      return {
        isValid: false,
        errors: [`Missing timestamp header: ${this.config.timestampHeaderName}`]
      };
    }
    
    try {
      const timestamp = new Date(parseInt(timestampHeader) * 1000);
      const now = new Date();
      const diff = Math.abs(now.getTime() - timestamp.getTime()) / 1000;
      
      if (diff > this.config.timestampTolerance!) {
        return {
          isValid: false,
          errors: [`Timestamp too old or too far in the future. Difference: ${diff}s`]
        };
      }
      
      return {
        isValid: true,
        errors: [],
        timestamp
      };
      
    } catch (error) {
      return {
        isValid: false,
        errors: ['Invalid timestamp format']
      };
    }
  }

  private generateSignature(body: Buffer): string {
    const hmac = createHmac(this.config.algorithm, this.config.secret);
    hmac.update(body);
    return hmac.digest('hex');
  }

  private timingSafeEqual(a: Buffer, b: Buffer): boolean {
    if (a.length !== b.length) {
      return false;
    }
    
    try {
      return timingSafeEqual(a, b);
    } catch (error) {
      return false;
    }
  }

  private constructWebhookPayload(
    parsedBody: any,
    headers: Record<string, string>,
    timestamp?: Date
  ): WebhookPayload {
    return {
      event: parsedBody.event || parsedBody.type || 'unknown',
      provider: this.extractProvider(headers, parsedBody),
      data: parsedBody,
      timestamp: timestamp || new Date(),
      signature: headers[this.config.headerName]
    };
  }

  private extractProvider(headers: Record<string, string>, body: any): string {
    // Try to extract provider from headers
    if (headers['x-github-event']) return 'github';
    if (headers['x-slack-signature']) return 'slack';
    if (headers['x-vercel-signature']) return 'vercel';
    if (headers['x-netlify-event']) return 'netlify';
    if (headers['x-webhook-source']) return headers['x-webhook-source'];
    
    // Try to extract from body
    if (body.sender?.type === 'User' || body.repository) return 'github';
    if (body.token && body.team_id) return 'slack';
    if (body.deploymentId) return 'vercel';
    if (body.site_id) return 'netlify';
    
    return 'unknown';
  }
}

// Provider-specific webhook validators
export class GitHubWebhookValidator extends WebhookValidator {
  constructor(secret: string) {
    super(secret, {
      algorithm: 'sha256',
      headerName: 'x-hub-signature-256',
      headerPrefix: 'sha256=',
      requireTimestamp: false
    });
  }
}

export class SlackWebhookValidator extends WebhookValidator {
  constructor(secret: string) {
    super(secret, {
      algorithm: 'sha256',
      headerName: 'x-slack-signature',
      headerPrefix: 'v0=',
      requireTimestamp: true,
      timestampHeaderName: 'x-slack-request-timestamp',
      timestampTolerance: 300
    });
  }
}

export class VercelWebhookValidator extends WebhookValidator {
  constructor(secret: string) {
    super(secret, {
      algorithm: 'sha1',
      headerName: 'x-vercel-signature',
      headerPrefix: 'sha1=',
      requireTimestamp: false
    });
  }
}

export class NetlifyWebhookValidator extends WebhookValidator {
  constructor(secret: string) {
    super(secret, {
      algorithm: 'sha256',
      headerName: 'x-netlify-signature',
      headerPrefix: 'sha256=',
      requireTimestamp: false
    });
  }
}

export class JiraWebhookValidator extends WebhookValidator {
  constructor(secret: string) {
    super(secret, {
      algorithm: 'sha256',
      headerName: 'x-atlassian-webhook-signature',
      headerPrefix: 'sha256=',
      requireTimestamp: false
    });
  }
}

export class AsanaWebhookValidator extends WebhookValidator {
  constructor(secret: string) {
    super(secret, {
      algorithm: 'sha256',
      headerName: 'x-hook-signature',
      headerPrefix: 'sha256=',
      requireTimestamp: false
    });
  }
}

export class FigmaWebhookValidator extends WebhookValidator {
  constructor(secret: string) {
    super(secret, {
      algorithm: 'sha256',
      headerName: 'x-figma-signature',
      headerPrefix: '',
      requireTimestamp: false
    });
  }
}

// Webhook validator factory
export class WebhookValidatorFactory {
  static create(provider: string, secret: string): WebhookValidator {
    switch (provider.toLowerCase()) {
      case 'github':
        return new GitHubWebhookValidator(secret);
      case 'slack':
        return new SlackWebhookValidator(secret);
      case 'vercel':
        return new VercelWebhookValidator(secret);
      case 'netlify':
        return new NetlifyWebhookValidator(secret);
      case 'jira':
        return new JiraWebhookValidator(secret);
      case 'asana':
        return new AsanaWebhookValidator(secret);
      case 'figma':
        return new FigmaWebhookValidator(secret);
      default:
        return new WebhookValidator(secret);
    }
  }
}

// Webhook payload sanitizer
export class WebhookPayloadSanitizer {
  private static sensitiveFields = [
    'password',
    'token',
    'secret',
    'key',
    'authorization',
    'credential',
    'private_key',
    'access_token',
    'refresh_token',
    'api_key',
    'client_secret'
  ];

  static sanitize(payload: any): any {
    if (typeof payload !== 'object' || payload === null) {
      return payload;
    }

    if (Array.isArray(payload)) {
      return payload.map(item => this.sanitize(item));
    }

    const sanitized: any = {};
    
    for (const [key, value] of Object.entries(payload)) {
      const lowerKey = key.toLowerCase();
      
      if (this.sensitiveFields.some(field => lowerKey.includes(field))) {
        sanitized[key] = '[REDACTED]';
      } else if (typeof value === 'object' && value !== null) {
        sanitized[key] = this.sanitize(value);
      } else {
        sanitized[key] = value;
      }
    }

    return sanitized;
  }
}

// Webhook rate limiter
export class WebhookRateLimiter {
  private requestCounts: Map<string, { count: number; resetTime: number }> = new Map();
  private maxRequests: number;
  private windowMs: number;

  constructor(maxRequests: number = 100, windowMs: number = 60000) {
    this.maxRequests = maxRequests;
    this.windowMs = windowMs;
  }

  checkLimit(identifier: string): boolean {
    const now = Date.now();
    const record = this.requestCounts.get(identifier);

    if (!record || now >= record.resetTime) {
      this.requestCounts.set(identifier, {
        count: 1,
        resetTime: now + this.windowMs
      });
      return true;
    }

    if (record.count >= this.maxRequests) {
      return false;
    }

    record.count++;
    return true;
  }

  cleanup(): void {
    const now = Date.now();
    for (const [identifier, record] of this.requestCounts.entries()) {
      if (now >= record.resetTime) {
        this.requestCounts.delete(identifier);
      }
    }
  }
}