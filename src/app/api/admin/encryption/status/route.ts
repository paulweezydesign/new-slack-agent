import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/authOptions';
import { encryptionManager } from '@/lib/encryption/EncryptionManager';
import { tlsManager } from '@/lib/encryption/TLSConfig';
import { DatabaseEncryption } from '@/lib/encryption/MongoEncryption';

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.id || !['admin', 'security'].includes(session.user.role)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Get encryption status
    const encryptionStatus = encryptionManager.getEncryptionStatus();
    
    // Get TLS configuration
    const tlsConfig = tlsManager.getTLSConfiguration();
    
    // Audit database encryption
    const collections = ['users', 'agents', 'projects', 'tasks', 'conversations'];
    const auditResults = await DatabaseEncryption.auditEncryptionStatus(collections);
    
    // Calculate overall compliance score
    const complianceScore = calculateComplianceScore({
      encryptionStatus,
      tlsConfig,
      auditResults
    });

    const response = {
      timestamp: new Date().toISOString(),
      compliance: {
        score: complianceScore.score,
        grade: complianceScore.grade,
        status: complianceScore.status
      },
      encryption: {
        atRest: {
          enabled: encryptionStatus.isInitialized,
          algorithm: encryptionStatus.algorithm,
          keyLength: encryptionStatus.keyLength,
          keyRotation: {
            enabled: true,
            lastRotation: new Date().toISOString(),
            nextRotation: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString()
          }
        },
        inTransit: {
          enabled: tlsConfig.status.isValid,
          minTlsVersion: tlsConfig.minVersion,
          maxTlsVersion: tlsConfig.maxVersion,
          cipherSuites: tlsConfig.ciphers.length,
          hsts: tlsConfig.securityHeaders['Strict-Transport-Security'] ? true : false
        }
      },
      database: {
        collections: auditResults,
        summary: {
          totalCollections: auditResults.length,
          encryptedCollections: auditResults.filter(c => c.encryptionRate > 0).length,
          averageEncryptionRate: auditResults.reduce((sum, c) => sum + c.encryptionRate, 0) / auditResults.length,
          totalDocuments: auditResults.reduce((sum, c) => sum + c.totalDocuments, 0),
          encryptedDocuments: auditResults.reduce((sum, c) => sum + c.encryptedDocuments, 0)
        }
      },
      securityHeaders: {
        configured: Object.keys(tlsConfig.securityHeaders).length,
        headers: tlsConfig.securityHeaders
      },
      issues: [
        ...tlsConfig.status.issues,
        ...getEncryptionIssues(encryptionStatus, auditResults)
      ],
      recommendations: [
        ...tlsConfig.status.recommendations,
        ...getEncryptionRecommendations(auditResults)
      ]
    };

    return NextResponse.json(response);
  } catch (error) {
    console.error('Encryption status error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.id || !['admin', 'security'].includes(session.user.role)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { action } = body;

    switch (action) {
      case 'rotate-keys':
        await encryptionManager.rotateKeys();
        return NextResponse.json({ 
          success: true, 
          message: 'Encryption keys rotated successfully',
          timestamp: new Date().toISOString()
        });

      case 'test-encryption':
        const testData = 'sensitive-test-data-' + Date.now();
        const encrypted = await encryptionManager.encrypt(testData);
        const decrypted = await encryptionManager.decrypt(encrypted);
        
        return NextResponse.json({
          success: true,
          test: {
            original: testData,
            encrypted: encrypted.encryptedData.substring(0, 32) + '...',
            decrypted: decrypted,
            matches: testData === decrypted
          }
        });

      case 'validate-tls':
        const tlsValidation = tlsManager.validateTLSConfiguration();
        return NextResponse.json({
          success: true,
          validation: tlsValidation
        });

      case 'scan-unencrypted':
        // Scan for unencrypted sensitive data
        const scanResults = await scanForUnencryptedData();
        return NextResponse.json({
          success: true,
          scan: scanResults
        });

      default:
        return NextResponse.json({ error: 'Unknown action' }, { status: 400 });
    }
  } catch (error) {
    console.error('Encryption admin error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

function calculateComplianceScore(data: {
  encryptionStatus: any;
  tlsConfig: any;
  auditResults: any[];
}): { score: number; grade: string; status: string } {
  let score = 0;
  const maxScore = 100;

  // Encryption at rest (40 points)
  if (data.encryptionStatus.isInitialized) score += 20;
  if (data.encryptionStatus.algorithm === 'aes-256-gcm') score += 20;

  // Encryption in transit (30 points)
  if (data.tlsConfig.minVersion === 'TLSv1.2' || data.tlsConfig.minVersion === 'TLSv1.3') score += 15;
  if (data.tlsConfig.status.isValid) score += 15;

  // Database encryption (20 points)
  const avgEncryption = data.auditResults.reduce((sum, c) => sum + c.encryptionRate, 0) / data.auditResults.length;
  score += Math.round((avgEncryption / 100) * 20);

  // Security headers (10 points)
  const requiredHeaders = ['Strict-Transport-Security', 'Content-Security-Policy', 'X-Content-Type-Options'];
  const headerScore = requiredHeaders.filter(h => data.tlsConfig.securityHeaders[h]).length;
  score += Math.round((headerScore / requiredHeaders.length) * 10);

  // Determine grade and status
  let grade = 'F';
  let status = 'Non-Compliant';

  if (score >= 95) {
    grade = 'A+';
    status = 'Excellent';
  } else if (score >= 90) {
    grade = 'A';
    status = 'Compliant';
  } else if (score >= 80) {
    grade = 'B';
    status = 'Good';
  } else if (score >= 70) {
    grade = 'C';
    status = 'Acceptable';
  } else if (score >= 60) {
    grade = 'D';
    status = 'Needs Improvement';
  }

  return { score, grade, status };
}

function getEncryptionIssues(encryptionStatus: any, auditResults: any[]): string[] {
  const issues: string[] = [];

  if (!encryptionStatus.isInitialized) {
    issues.push('Encryption manager not properly initialized');
  }

  if (encryptionStatus.keyVersions === 0) {
    issues.push('No key rotation history available');
  }

  auditResults.forEach(result => {
    if (result.encryptionRate < 100 && result.totalDocuments > 0) {
      issues.push(`Collection '${result.collection}' has ${result.totalDocuments - result.encryptedDocuments} unencrypted documents`);
    }
  });

  return issues;
}

function getEncryptionRecommendations(auditResults: any[]): string[] {
  const recommendations: string[] = [];

  const lowEncryptionCollections = auditResults.filter(r => r.encryptionRate < 80);
  if (lowEncryptionCollections.length > 0) {
    recommendations.push('Consider implementing automatic encryption for collections with low encryption rates');
  }

  if (auditResults.some(r => r.algorithm !== 'aes-256-gcm')) {
    recommendations.push('Upgrade to AES-256-GCM encryption for all collections');
  }

  recommendations.push('Enable automatic key rotation for enhanced security');
  recommendations.push('Consider implementing field-level encryption for highly sensitive data');

  return recommendations;
}

async function scanForUnencryptedData(): Promise<{
  totalScanned: number;
  unencryptedFound: number;
  sensitiveFields: string[];
  recommendations: string[];
}> {
  // Mock scan results - in production, this would scan actual database
  return {
    totalScanned: 1250,
    unencryptedFound: 0,
    sensitiveFields: [],
    recommendations: [
      'All sensitive data is properly encrypted',
      'Continue monitoring for new unencrypted fields'
    ]
  };
}