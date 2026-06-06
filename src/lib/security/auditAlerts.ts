import { EventEmitter } from 'events';
import { AuditLog, type IAuditLog, type AuditEventType, type AuditCategory } from '@/lib/models/AuditLog';
import connectToDatabase from '@/lib/mongodb';

export interface AlertRule {
  id: string;
  name: string;
  description: string;
  category: AuditCategory;
  eventTypes?: AuditEventType[];
  severity: 'low' | 'medium' | 'high' | 'critical';
  conditions: AlertCondition[];
  actions: AlertAction[];
  enabled: boolean;
  timeWindow: number; // minutes
  threshold: number;
  cooldown: number; // minutes
  tags: string[];
}

export interface AlertCondition {
  field: string;
  operator: 'equals' | 'contains' | 'gt' | 'lt' | 'gte' | 'lte' | 'in' | 'regex';
  value: any;
  caseSensitive?: boolean;
}

export interface AlertAction {
  type: 'email' | 'webhook' | 'slack' | 'sms' | 'ticket';
  target: string;
  template?: string;
  priority: 'low' | 'medium' | 'high' | 'critical';
}

export interface Alert {
  id: string;
  ruleId: string;
  ruleName: string;
  tenantId?: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  title: string;
  description: string;
  eventCount: number;
  firstEvent: Date;
  lastEvent: Date;
  status: 'open' | 'acknowledged' | 'resolved' | 'suppressed';
  assignee?: string;
  triggeringEvents: string[]; // audit log IDs
  metadata: Record<string, any>;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Advanced Audit Alert Engine
 * Monitors audit logs and triggers alerts based on configurable rules
 */
export class AuditAlertEngine extends EventEmitter {
  private alertRules: Map<string, AlertRule> = new Map();
  private activeAlerts: Map<string, Alert> = new Map();
  private alertCooldowns: Map<string, Date> = new Map();
  private monitoringInterval: NodeJS.Timeout | null = null;
  
  constructor() {
    super();
    this.setupDefaultRules();
    this.startMonitoring();
  }

  /**
   * Setup default security alert rules
   */
  private setupDefaultRules(): void {
    const defaultRules: AlertRule[] = [
      {
        id: 'failed-login-burst',
        name: 'Multiple Failed Logins',
        description: 'Detect multiple failed login attempts from same IP',
        category: 'authentication',
        eventTypes: ['user_login_failed'],
        severity: 'high',
        conditions: [
          { field: 'ipAddress', operator: 'equals', value: '{{ipAddress}}' }
        ],
        actions: [
          { type: 'email', target: 'security@dev-agency.com', priority: 'high' },
          { type: 'slack', target: '#security-alerts', priority: 'high' }
        ],
        enabled: true,
        timeWindow: 15, // 15 minutes
        threshold: 5,
        cooldown: 60, // 1 hour
        tags: ['brute-force', 'authentication']
      },
      {
        id: 'privilege-escalation',
        name: 'Privilege Escalation Attempt',
        description: 'Detect attempts to escalate privileges',
        category: 'authorization',
        eventTypes: ['permission_changed', 'role_changed'],
        severity: 'critical',
        conditions: [
          { field: 'newValues.role', operator: 'in', value: ['admin', 'superuser'] }
        ],
        actions: [
          { type: 'email', target: 'security@dev-agency.com', priority: 'critical' },
          { type: 'slack', target: '#security-critical', priority: 'critical' },
          { type: 'ticket', target: 'security-team', priority: 'critical' }
        ],
        enabled: true,
        timeWindow: 5,
        threshold: 1,
        cooldown: 30,
        tags: ['privilege-escalation', 'authorization']
      },
      {
        id: 'bulk-data-access',
        name: 'Bulk Data Access',
        description: 'Detect unusual bulk data access patterns',
        category: 'data',
        eventTypes: ['data_read', 'data_exported'],
        severity: 'high',
        conditions: [
          { field: 'metadata.recordCount', operator: 'gt', value: 1000 }
        ],
        actions: [
          { type: 'email', target: 'dpo@dev-agency.com', priority: 'high' },
          { type: 'slack', target: '#data-protection', priority: 'medium' }
        ],
        enabled: true,
        timeWindow: 60,
        threshold: 3,
        cooldown: 120,
        tags: ['data-protection', 'bulk-access']
      },
      {
        id: 'suspicious-ip-activity',
        name: 'Suspicious IP Activity',
        description: 'Detect activity from known malicious IPs',
        category: 'security',
        severity: 'critical',
        conditions: [
          { field: 'ipAddress', operator: 'regex', value: '^(10\\.0\\.0\\.1|192\\.168\\.1\\.666)$' }
        ],
        actions: [
          { type: 'webhook', target: 'https://security.dev-agency.com/api/block-ip', priority: 'critical' },
          { type: 'email', target: 'security@dev-agency.com', priority: 'critical' }
        ],
        enabled: true,
        timeWindow: 1,
        threshold: 1,
        cooldown: 10,
        tags: ['ip-blocking', 'threat-intelligence']
      },
      {
        id: 'after-hours-activity',
        name: 'After Hours Activity',
        description: 'Detect unusual activity outside business hours',
        category: 'security',
        severity: 'medium',
        conditions: [
          { field: 'metadata.hour', operator: 'lt', value: 6 },
          { field: 'metadata.hour', operator: 'gt', value: 22 }
        ],
        actions: [
          { type: 'slack', target: '#security-monitoring', priority: 'medium' }
        ],
        enabled: true,
        timeWindow: 60,
        threshold: 5,
        cooldown: 480, // 8 hours
        tags: ['after-hours', 'anomaly']
      },
      {
        id: 'gdpr-violation',
        name: 'GDPR Compliance Violation',
        description: 'Detect potential GDPR compliance violations',
        category: 'compliance',
        severity: 'critical',
        conditions: [
          { field: 'complianceFlags', operator: 'contains', value: 'gdpr-violation' }
        ],
        actions: [
          { type: 'email', target: 'dpo@dev-agency.com', priority: 'critical' },
          { type: 'ticket', target: 'compliance-team', priority: 'critical' }
        ],
        enabled: true,
        timeWindow: 1,
        threshold: 1,
        cooldown: 60,
        tags: ['gdpr', 'compliance']
      }
    ];

    defaultRules.forEach(rule => {
      this.alertRules.set(rule.id, rule);
    });
  }

  /**
   * Add or update an alert rule
   */
  addRule(rule: AlertRule): void {
    this.alertRules.set(rule.id, rule);
    this.emit('ruleAdded', rule);
  }

  /**
   * Remove an alert rule
   */
  removeRule(ruleId: string): boolean {
    const removed = this.alertRules.delete(ruleId);
    if (removed) {
      this.emit('ruleRemoved', ruleId);
    }
    return removed;
  }

  /**
   * Get all alert rules
   */
  getRules(): AlertRule[] {
    return Array.from(this.alertRules.values());
  }

  /**
   * Enable/disable a rule
   */
  toggleRule(ruleId: string, enabled: boolean): boolean {
    const rule = this.alertRules.get(ruleId);
    if (rule) {
      rule.enabled = enabled;
      this.emit('ruleToggled', { ruleId, enabled });
      return true;
    }
    return false;
  }

  /**
   * Process audit log against all rules
   */
  async processAuditLog(auditLog: IAuditLog): Promise<void> {
    const matchingRules = this.findMatchingRules(auditLog);
    
    for (const rule of matchingRules) {
      await this.evaluateRule(rule, auditLog);
    }
  }

  /**
   * Find rules that match the audit log
   */
  private findMatchingRules(auditLog: IAuditLog): AlertRule[] {
    return Array.from(this.alertRules.values()).filter(rule => {
      if (!rule.enabled) return false;
      
      // Check category match
      if (rule.category !== auditLog.category) return false;
      
      // Check event type match (if specified)
      if (rule.eventTypes && !rule.eventTypes.includes(auditLog.eventType)) {
        return false;
      }
      
      // Check all conditions
      return rule.conditions.every(condition => 
        this.evaluateCondition(condition, auditLog)
      );
    });
  }

  /**
   * Evaluate a single condition against audit log
   */
  private evaluateCondition(condition: AlertCondition, auditLog: IAuditLog): boolean {
    const fieldValue = this.getFieldValue(condition.field, auditLog);
    
    switch (condition.operator) {
      case 'equals':
        return fieldValue === condition.value;
      case 'contains':
        return String(fieldValue).includes(String(condition.value));
      case 'gt':
        return Number(fieldValue) > Number(condition.value);
      case 'lt':
        return Number(fieldValue) < Number(condition.value);
      case 'gte':
        return Number(fieldValue) >= Number(condition.value);
      case 'lte':
        return Number(fieldValue) <= Number(condition.value);
      case 'in':
        return Array.isArray(condition.value) && condition.value.includes(fieldValue);
      case 'regex':
        const regex = new RegExp(condition.value, condition.caseSensitive ? 'g' : 'gi');
        return regex.test(String(fieldValue));
      default:
        return false;
    }
  }

  /**
   * Get field value from audit log (supports nested fields)
   */
  private getFieldValue(field: string, auditLog: IAuditLog): any {
    if (field.includes('.')) {
      const parts = field.split('.');
      let value: any = auditLog;
      for (const part of parts) {
        value = value?.[part];
      }
      return value;
    }
    return (auditLog as any)[field];
  }

  /**
   * Evaluate rule and potentially trigger alert
   */
  private async evaluateRule(rule: AlertRule, auditLog: IAuditLog): Promise<void> {
    const alertKey = `${rule.id}-${auditLog.tenantId || 'global'}`;
    
    // Check cooldown
    const cooldownEnd = this.alertCooldowns.get(alertKey);
    if (cooldownEnd && new Date() < cooldownEnd) {
      return; // Still in cooldown
    }

    // Count matching events in time window
    const windowStart = new Date(Date.now() - rule.timeWindow * 60 * 1000);
    const matchingEvents = await this.countMatchingEvents(rule, auditLog, windowStart);
    
    if (matchingEvents >= rule.threshold) {
      await this.triggerAlert(rule, auditLog, matchingEvents);
      
      // Set cooldown
      const cooldownEnd = new Date(Date.now() + rule.cooldown * 60 * 1000);
      this.alertCooldowns.set(alertKey, cooldownEnd);
    }
  }

  /**
   * Count matching events in time window
   */
  private async countMatchingEvents(
    rule: AlertRule, 
    auditLog: IAuditLog, 
    windowStart: Date
  ): Promise<number> {
    await connectToDatabase();
    
    const query: any = {
      category: rule.category,
      timestamp: { $gte: windowStart }
    };
    
    if (rule.eventTypes) {
      query.eventType = { $in: rule.eventTypes };
    }
    
    if (auditLog.tenantId) {
      query.tenantId = auditLog.tenantId;
    }
    
    // Apply rule conditions to query
    for (const condition of rule.conditions) {
      if (condition.field === 'ipAddress' && condition.operator === 'equals') {
        query.ipAddress = auditLog.ipAddress;
      }
      // Add more condition mappings as needed
    }
    
    return await AuditLog.countDocuments(query);
  }

  /**
   * Trigger an alert
   */
  private async triggerAlert(
    rule: AlertRule, 
    auditLog: IAuditLog, 
    eventCount: number
  ): Promise<void> {
    const alertId = `${rule.id}-${Date.now()}`;
    
    const alert: Alert = {
      id: alertId,
      ruleId: rule.id,
      ruleName: rule.name,
      tenantId: auditLog.tenantId,
      severity: rule.severity,
      title: `${rule.name} - ${eventCount} events detected`,
      description: this.generateAlertDescription(rule, auditLog, eventCount),
      eventCount,
      firstEvent: new Date(Date.now() - rule.timeWindow * 60 * 1000),
      lastEvent: auditLog.timestamp,
      status: 'open',
      triggeringEvents: [auditLog._id],
      metadata: {
        ipAddress: auditLog.ipAddress,
        userId: auditLog.userId,
        userAgent: auditLog.userAgent,
        ruleConditions: rule.conditions,
        threshold: rule.threshold,
        timeWindow: rule.timeWindow
      },
      createdAt: new Date(),
      updatedAt: new Date()
    };
    
    this.activeAlerts.set(alertId, alert);
    
    // Execute alert actions
    await this.executeAlertActions(rule, alert, auditLog);
    
    // Emit alert event
    this.emit('alertTriggered', alert);
    
    console.warn('SECURITY ALERT TRIGGERED:', {
      rule: rule.name,
      severity: rule.severity,
      eventCount,
      tenantId: auditLog.tenantId,
      ipAddress: auditLog.ipAddress
    });
  }

  /**
   * Generate alert description
   */
  private generateAlertDescription(
    rule: AlertRule, 
    auditLog: IAuditLog, 
    eventCount: number
  ): string {
    return `${rule.description}\n\n` +
           `Event Count: ${eventCount}\n` +
           `Time Window: ${rule.timeWindow} minutes\n` +
           `Triggering Event: ${auditLog.eventType}\n` +
           `IP Address: ${auditLog.ipAddress}\n` +
           `User ID: ${auditLog.userId || 'N/A'}\n` +
           `Tenant ID: ${auditLog.tenantId || 'N/A'}\n` +
           `Timestamp: ${auditLog.timestamp.toISOString()}`;
  }

  /**
   * Execute alert actions
   */
  private async executeAlertActions(
    rule: AlertRule, 
    alert: Alert, 
    auditLog: IAuditLog
  ): Promise<void> {
    const actionPromises = rule.actions.map(action => 
      this.executeAction(action, alert, auditLog)
    );
    
    await Promise.allSettled(actionPromises);
  }

  /**
   * Execute a single alert action
   */
  private async executeAction(
    action: AlertAction, 
    alert: Alert, 
    auditLog: IAuditLog
  ): Promise<void> {
    try {
      switch (action.type) {
        case 'email':
          await this.sendEmailAlert(action, alert);
          break;
        case 'webhook':
          await this.sendWebhookAlert(action, alert, auditLog);
          break;
        case 'slack':
          await this.sendSlackAlert(action, alert);
          break;
        case 'sms':
          await this.sendSMSAlert(action, alert);
          break;
        case 'ticket':
          await this.createTicket(action, alert);
          break;
      }
      
      this.emit('actionExecuted', { action, alert });
      
    } catch (error) {
      console.error(`Failed to execute ${action.type} action:`, error);
      this.emit('actionFailed', { action, alert, error });
    }
  }

  private async sendEmailAlert(action: AlertAction, alert: Alert): Promise<void> {
    // In production, integrate with email service (SendGrid, SES, etc.)
    console.log(`EMAIL ALERT: ${action.target} - ${alert.title}`);
  }

  private async sendWebhookAlert(
    action: AlertAction, 
    alert: Alert, 
    auditLog: IAuditLog
  ): Promise<void> {
    const payload = {
      alert,
      auditLog: {
        eventType: auditLog.eventType,
        ipAddress: auditLog.ipAddress,
        userId: auditLog.userId,
        timestamp: auditLog.timestamp
      }
    };
    
    const response = await fetch(action.target, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    
    if (!response.ok) {
      throw new Error(`Webhook failed: ${response.status}`);
    }
  }

  private async sendSlackAlert(action: AlertAction, alert: Alert): Promise<void> {
    // In production, integrate with Slack API
    console.log(`SLACK ALERT: ${action.target} - ${alert.title}`);
  }

  private async sendSMSAlert(action: AlertAction, alert: Alert): Promise<void> {
    // In production, integrate with SMS service (Twilio, etc.)
    console.log(`SMS ALERT: ${action.target} - ${alert.title}`);
  }

  private async createTicket(action: AlertAction, alert: Alert): Promise<void> {
    // In production, integrate with ticketing system (Jira, ServiceNow, etc.)
    console.log(`TICKET CREATED: ${action.target} - ${alert.title}`);
  }

  /**
   * Start monitoring for alerts
   */
  private startMonitoring(): void {
    // Monitor every 30 seconds
    this.monitoringInterval = setInterval(async () => {
      try {
        await this.performPeriodicChecks();
      } catch (error) {
        console.error('Alert monitoring error:', error);
      }
    }, 30000);
  }

  /**
   * Perform periodic alert checks
   */
  private async performPeriodicChecks(): Promise<void> {
    // Clean up old cooldowns
    const now = new Date();
    for (const [key, expiry] of this.alertCooldowns.entries()) {
      if (now > expiry) {
        this.alertCooldowns.delete(key);
      }
    }
    
    // Auto-resolve old alerts
    for (const [alertId, alert] of this.activeAlerts.entries()) {
      const age = now.getTime() - alert.createdAt.getTime();
      const maxAge = 24 * 60 * 60 * 1000; // 24 hours
      
      if (age > maxAge && alert.status === 'open') {
        alert.status = 'resolved';
        alert.updatedAt = now;
        this.emit('alertAutoResolved', alert);
      }
    }
  }

  /**
   * Get active alerts
   */
  getActiveAlerts(): Alert[] {
    return Array.from(this.activeAlerts.values()).filter(
      alert => alert.status === 'open'
    );
  }

  /**
   * Get alert statistics
   */
  getAlertStats(): {
    totalRules: number;
    enabledRules: number;
    activeAlerts: number;
    alertsBySeverity: Record<string, number>;
    activeCooldowns: number;
  } {
    const alertsBySeverity: Record<string, number> = {};
    let activeAlerts = 0;
    
    for (const alert of this.activeAlerts.values()) {
      if (alert.status === 'open') {
        activeAlerts++;
        alertsBySeverity[alert.severity] = (alertsBySeverity[alert.severity] || 0) + 1;
      }
    }
    
    return {
      totalRules: this.alertRules.size,
      enabledRules: Array.from(this.alertRules.values()).filter(r => r.enabled).length,
      activeAlerts,
      alertsBySeverity,
      activeCooldowns: this.alertCooldowns.size
    };
  }

  /**
   * Stop monitoring
   */
  stop(): void {
    if (this.monitoringInterval) {
      clearInterval(this.monitoringInterval);
      this.monitoringInterval = null;
    }
  }
}

// Export singleton instance
export const auditAlertEngine = new AuditAlertEngine();

export default auditAlertEngine;