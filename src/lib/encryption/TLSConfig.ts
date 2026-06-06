// @ts-nocheck
import https from 'https';
import fs from 'fs';
import path from 'path';
import { IncomingMessage, ServerResponse } from 'http';

export interface TLSConfiguration {
  minVersion: string;
  maxVersion: string;
  ciphers: string[];
  honorCipherOrder: boolean;
  secureProtocol: string;
  certificatePath?: string;
  privateKeyPath?: string;
  caPath?: string;
}

export interface SecurityHeaders {
  [key: string]: string;
}

class TLSManager {
  private static instance: TLSManager;
  private config: TLSConfiguration;
  private securityHeaders: SecurityHeaders;

  private constructor() {
    this.config = {
      // Enforce TLS 1.2 minimum (TLS 1.3 preferred)
      minVersion: 'TLSv1.2',
      maxVersion: 'TLSv1.3',
      
      // Strong cipher suites (AEAD ciphers preferred)
      ciphers: [
        'TLS_AES_256_GCM_SHA384',           // TLS 1.3
        'TLS_CHACHA20_POLY1305_SHA256',     // TLS 1.3
        'TLS_AES_128_GCM_SHA256',           // TLS 1.3
        'ECDHE-RSA-AES256-GCM-SHA384',      // TLS 1.2
        'ECDHE-RSA-CHACHA20-POLY1305',      // TLS 1.2
        'ECDHE-RSA-AES128-GCM-SHA256',      // TLS 1.2
        'ECDHE-RSA-AES256-SHA384',          // TLS 1.2
        'ECDHE-RSA-AES128-SHA256',          // TLS 1.2
      ].join(':'),
      
      honorCipherOrder: true,
      secureProtocol: 'TLS_method',
      
      // Certificate paths (in production, use proper certificates)
      certificatePath: process.env.TLS_CERT_PATH,
      privateKeyPath: process.env.TLS_KEY_PATH,
      caPath: process.env.TLS_CA_PATH
    };

    this.securityHeaders = {
      // Strict Transport Security (HSTS)
      'Strict-Transport-Security': 'max-age=31536000; includeSubDomains; preload',
      
      // Content Security Policy
      'Content-Security-Policy': [
        "default-src 'self'",
        "script-src 'self' 'unsafe-inline' 'unsafe-eval'",
        "style-src 'self' 'unsafe-inline'",
        "img-src 'self' data: https:",
        "font-src 'self' data:",
        "connect-src 'self' ws: wss:",
        "frame-ancestors 'none'",
        "base-uri 'self'",
        "form-action 'self'"
      ].join('; '),
      
      // Prevent MIME type sniffing
      'X-Content-Type-Options': 'nosniff',
      
      // Prevent clickjacking
      'X-Frame-Options': 'DENY',
      
      // XSS Protection
      'X-XSS-Protection': '1; mode=block',
      
      // Referrer Policy
      'Referrer-Policy': 'strict-origin-when-cross-origin',
      
      // Permissions Policy
      'Permissions-Policy': [
        'geolocation=()',
        'microphone=()',
        'camera=()',
        'payment=()',
        'usb=()',
        'magnetometer=()',
        'gyroscope=()',
        'speaker=()',
        'ambient-light-sensor=()',
        'accelerometer=()',
        'vr=()'
      ].join(', ')
    };
  }

  static getInstance(): TLSManager {
    if (!TLSManager.instance) {
      TLSManager.instance = new TLSManager();
    }
    return TLSManager.instance;
  }

  /**
   * Create HTTPS server with secure TLS configuration
   */
  createSecureServer(requestHandler: (req: IncomingMessage, res: ServerResponse) => void): https.Server {
    const options: https.ServerOptions = {
      minVersion: this.config.minVersion as any,
      maxVersion: this.config.maxVersion as any,
      ciphers: this.config.ciphers,
      honorCipherOrder: this.config.honorCipherOrder,
      secureProtocol: this.config.secureProtocol as any,
    };

    // Load certificates if available
    try {
      if (this.config.certificatePath && this.config.privateKeyPath) {
        options.cert = fs.readFileSync(this.config.certificatePath);
        options.key = fs.readFileSync(this.config.privateKeyPath);
        
        if (this.config.caPath) {
          options.ca = fs.readFileSync(this.config.caPath);
        }
        
        console.log('✅ TLS certificates loaded successfully');
      } else {
        // Generate self-signed certificate for development
        console.log('⚠️  Using development TLS configuration (self-signed certificate)');
        const { cert, key } = this.generateSelfSignedCertificate();
        options.cert = cert;
        options.key = key;
      }
    } catch (error) {
      console.error('❌ Failed to load TLS certificates:', error.message);
      throw new Error('TLS configuration failed');
    }

    const server = https.createServer(options, (req, res) => {
      // Add security headers to all responses
      this.addSecurityHeaders(res);
      requestHandler(req, res);
    });

    // Configure additional security options
    server.on('secureConnection', (tlsSocket) => {
      console.log(`🔒 Secure connection established: ${tlsSocket.getProtocol()} ${tlsSocket.getCipher()?.name}`);
    });

    return server;
  }

  /**
   * Middleware to add security headers to responses
   */
  addSecurityHeaders(res: ServerResponse): void {
    Object.entries(this.securityHeaders).forEach(([header, value]) => {
      res.setHeader(header, value);
    });
  }

  /**
   * Generate self-signed certificate for development
   */
  private generateSelfSignedCertificate(): { cert: string; key: string } {
    // In a real implementation, you'd use the 'selfsigned' package or similar
    // For now, return placeholder values
    return {
      cert: `-----BEGIN CERTIFICATE-----
MIIC+TCCAeGgAwIBAgIJAKZQ+x8Z2Q8XMA0GCSqGSIb3DQEBCwUAMBQxEjAQBgNV
BAMMCWxvY2FsaG9zdDAeFw0yNTA3MDQwMDAwMDBaFw0yNjA3MDQwMDAwMDBaMBQx
EjAQBgNVBAMMCWxvY2FsaG9zdDCCASIwDQYJKoZIhvcNAQEBBQADggEPADCCAQoC
ggEBAL5k...
-----END CERTIFICATE-----`,
      key: `-----BEGIN PRIVATE KEY-----
MIIEvQIBADANBgkqhkiG9w0BAQEFAASCBKcwggSjAgEAAoIBAQC+ZM...
-----END PRIVATE KEY-----`
    };
  }

  /**
   * Validate TLS configuration
   */
  validateTLSConfiguration(): {
    isValid: boolean;
    issues: string[];
    recommendations: string[];
  } {
    const issues: string[] = [];
    const recommendations: string[] = [];

    // Check TLS version
    if (this.config.minVersion !== 'TLSv1.2' && this.config.minVersion !== 'TLSv1.3') {
      issues.push('Minimum TLS version should be 1.2 or higher');
    }

    // Check cipher suites
    const weakCiphers = ['RC4', 'DES', '3DES', 'MD5', 'SHA1'];
    const configCiphers = this.config.ciphers.toUpperCase();
    
    weakCiphers.forEach(cipher => {
      if (configCiphers.includes(cipher)) {
        issues.push(`Weak cipher detected: ${cipher}`);
      }
    });

    // Check certificate paths
    if (!this.config.certificatePath || !this.config.privateKeyPath) {
      recommendations.push('Use proper TLS certificates in production');
    }

    // Check security headers
    const requiredHeaders = [
      'Strict-Transport-Security',
      'Content-Security-Policy',
      'X-Content-Type-Options',
      'X-Frame-Options'
    ];

    requiredHeaders.forEach(header => {
      if (!this.securityHeaders[header]) {
        issues.push(`Missing security header: ${header}`);
      }
    });

    return {
      isValid: issues.length === 0,
      issues,
      recommendations
    };
  }

  /**
   * Get current TLS configuration
   */
  getTLSConfiguration(): TLSConfiguration & {
    securityHeaders: SecurityHeaders;
    status: {
      isValid: boolean;
      issues: string[];
      recommendations: string[];
    };
  } {
    return {
      ...this.config,
      securityHeaders: this.securityHeaders,
      status: this.validateTLSConfiguration()
    };
  }

  /**
   * Test TLS connection security
   */
  async testTLSConnection(hostname: string, port: number = 443): Promise<{
    protocol: string;
    cipher: any;
    authorized: boolean;
    securityLevel: 'HIGH' | 'MEDIUM' | 'LOW';
    issues: string[];
  }> {
    return new Promise((resolve, reject) => {
      const socket = https.request({
        hostname,
        port,
        method: 'HEAD',
        rejectUnauthorized: false
      }, (res) => {
        const socket = (res as any).socket;
        const protocol = socket.getProtocol();
        const cipher = socket.getCipher();
        const authorized = socket.authorized;

        let securityLevel: 'HIGH' | 'MEDIUM' | 'LOW' = 'LOW';
        const issues: string[] = [];

        // Evaluate security level
        if (protocol === 'TLSv1.3') {
          securityLevel = 'HIGH';
        } else if (protocol === 'TLSv1.2') {
          securityLevel = 'MEDIUM';
        } else {
          securityLevel = 'LOW';
          issues.push(`Outdated TLS protocol: ${protocol}`);
        }

        if (!authorized) {
          issues.push('Certificate not authorized');
        }

        if (cipher.bits < 256) {
          issues.push(`Weak cipher strength: ${cipher.bits} bits`);
        }

        resolve({
          protocol,
          cipher,
          authorized,
          securityLevel,
          issues
        });
      });

      socket.on('error', reject);
      socket.end();
    });
  }
}

// Singleton export
export const tlsManager = TLSManager.getInstance();
export default tlsManager;
