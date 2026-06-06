# CI/CD Pipeline and Deployment Guide

## Overview

This guide provides comprehensive documentation for the CI/CD pipeline, Kubernetes deployment, and monitoring setup for the Dev Agency Multi-Agent Application.

## Table of Contents

1. [Architecture Overview](#architecture-overview)
2. [CI/CD Pipeline](#cicd-pipeline)
3. [Testing Strategy](#testing-strategy)
4. [Security Scanning](#security-scanning)
5. [Docker Containerization](#docker-containerization)
6. [Kubernetes Deployment](#kubernetes-deployment)
7. [Monitoring and Alerting](#monitoring-and-alerting)
8. [Logging and Observability](#logging-and-observability)
9. [Deployment Procedures](#deployment-procedures)
10. [Troubleshooting](#troubleshooting)
11. [Best Practices](#best-practices)

## Architecture Overview

The Dev Agency application follows a cloud-native architecture with the following components:

- **Application**: Next.js application with Node.js backend
- **Database**: MongoDB with replica set configuration
- **Cache**: Redis for session management and caching
- **Message Queue**: Socket.IO for real-time communication
- **Container Platform**: Docker for containerization
- **Orchestration**: Kubernetes for container orchestration
- **CI/CD**: GitHub Actions for automated pipelines
- **Monitoring**: Prometheus and Grafana for metrics and visualization
- **Logging**: ELK stack (Elasticsearch, Logstash/Fluentd, Kibana) for log aggregation
- **Security**: Multiple layers of security scanning and runtime protection

## CI/CD Pipeline

### Pipeline Structure

The CI/CD pipeline consists of the following stages:

1. **Code Quality Checks**
   - Linting (ESLint)
   - Type checking (TypeScript)
   - Code formatting (Prettier)

2. **Testing**
   - Unit tests (Jest)
   - Integration tests
   - Component tests (React Testing Library)
   - Database tests (MongoDB Memory Server)

3. **Security Scanning**
   - Dependency vulnerability scanning (Snyk)
   - Code security analysis (CodeQL)
   - Container security scanning (Trivy)
   - Secrets detection (TruffleHog)
   - Infrastructure as Code scanning (Checkov)

4. **Build**
   - Application build (Next.js)
   - Docker image creation
   - Image scanning and vulnerability assessment

5. **Deployment**
   - Staging deployment (develop branch)
   - Production deployment (release tags)
   - Health checks and smoke tests

### Workflow Files

- **Main CI/CD**: `.github/workflows/ci-cd.yml`
- **Security Scanning**: `.github/workflows/security-scan.yml`

### Environment Variables and Secrets

Required secrets in GitHub repository settings:

```bash
# Kubernetes access
KUBE_CONFIG_STAGING
KUBE_CONFIG_PRODUCTION

# Database connections
STAGING_MONGODB_URI
PRODUCTION_MONGODB_URI

# Application secrets
STAGING_NEXTAUTH_SECRET
PRODUCTION_NEXTAUTH_SECRET
STAGING_NEXTAUTH_URL
PRODUCTION_NEXTAUTH_URL

# Security scanning
SNYK_TOKEN

# Notifications
SLACK_WEBHOOK
```

## Testing Strategy

### Test Types

1. **Unit Tests**
   - Location: `src/**/__tests__/`
   - Framework: Jest with React Testing Library
   - Coverage target: >80%
   - Run command: `npm test`

2. **Integration Tests**
   - Database integration tests
   - API endpoint testing
   - Authentication flow testing
   - Run command: `npm run test:db`

3. **Component Tests**
   - React component testing
   - User interaction testing
   - Accessibility testing
   - Location: `src/components/__tests__/`

4. **End-to-End Tests**
   - Full user journey testing
   - Cross-browser compatibility
   - Performance testing

### Test Configuration

```javascript
// jest.config.js
const nextJest = require('next/jest');

const createJestConfig = nextJest({
  dir: './',
});

const customJestConfig = {
  setupFilesAfterEnv: ['<rootDir>/jest.setup.js'],
  moduleNameMapping: {
    '^@/(.*)$': '<rootDir>/src/$1',
  },
  testEnvironment: 'jest-environment-jsdom',
  collectCoverageFrom: [
    'src/**/*.{js,jsx,ts,tsx}',
    '!src/**/*.d.ts',
    '!src/types/**/*',
  ],
};

module.exports = createJestConfig(customJestConfig);
```

## Security Scanning

### Implemented Security Measures

1. **Dependency Scanning**
   - npm audit for known vulnerabilities
   - Snyk for comprehensive dependency analysis
   - License compliance checking

2. **Code Analysis**
   - GitHub CodeQL for semantic code analysis
   - ESLint security rules
   - TypeScript strict mode

3. **Container Security**
   - Trivy for container vulnerability scanning
   - Docker Bench Security for Docker best practices
   - Multi-stage builds for minimal attack surface

4. **Infrastructure Security**
   - Checkov for Kubernetes manifest scanning
   - Terrascan for infrastructure as code analysis
   - Network policies for pod-to-pod communication

5. **Runtime Security**
   - Pod Security Standards
   - RBAC (Role-Based Access Control)
   - Service mesh for encrypted communication

### Security Scanning Workflow

```yaml
# .github/workflows/security-scan.yml
name: Security Scan
on:
  schedule:
    - cron: '0 2 * * *'  # Daily
  push:
    branches: [ main, master ]
  pull_request:
    branches: [ main, master ]

jobs:
  security-audit:
    # Comprehensive security scanning
  dependency-check:
    # Dependency vulnerability assessment
  secrets-scan:
    # Secrets detection
  docker-security:
    # Container security scanning
  infrastructure-security:
    # IaC security analysis
```

## Docker Containerization

### Dockerfile Structure

```dockerfile
# Multi-stage build for production optimization
FROM node:18-alpine AS base
FROM base AS deps
FROM base AS builder
FROM base AS runner

# Security best practices
RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs
USER nextjs

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD curl -f http://localhost:3000/api/health || exit 1
```

### Docker Compose Configuration

The `docker-compose.yml` file provides a minimal local stack for the services that are currently wired up in-repo:

- Application container
- MongoDB
- Redis for caching
- Prometheus for basic host/container monitoring
- Grafana for visualization
- Node Exporter and cAdvisor

Nginx, Alertmanager, exporter sidecars, and production ingress/cert-manager assets are not part of the current local compose workflow.

### Build Arguments and Environment Variables

```bash
# Build arguments
NODE_ENV=production
NEXT_TELEMETRY_DISABLED=1

# Runtime environment variables
MONGODB_URI=mongodb://mongodb:27017/dev-agency
NEXTAUTH_URL=http://localhost:3000
NEXTAUTH_SECRET=your-secret-key
```

## Kubernetes Deployment

### Helm Chart Structure

```
k8s/helm/
├── Chart.yaml
├── values.yaml
├── values-staging.yaml
├── values-production.yaml
└── templates/
    ├── deployment.yaml
    ├── service.yaml
    ├── ingress.yaml
    ├── secrets.yaml
    ├── hpa.yaml
    └── _helpers.tpl
```

### Deployment Configurations

#### Staging Environment
- **Replicas**: 1
- **Resources**: 256Mi memory, 100m CPU
- **Autoscaling**: Disabled
- **Persistence**: 10Gi volumes

#### Production Environment
- **Replicas**: 3
- **Resources**: 1Gi memory, 500m CPU
- **Autoscaling**: 3-20 replicas based on CPU/memory
- **Persistence**: 100Gi volumes with high-performance storage

### Deployment Script

```bash
# Deploy to staging
./scripts/deploy.sh staging --tag v1.2.3

# Deploy to production with dry-run
./scripts/deploy.sh production --tag v1.2.3 --dry-run

# Force deployment skipping tests
./scripts/deploy.sh staging --force --skip-tests
```

### Health Checks and Probes

```yaml
livenessProbe:
  httpGet:
    path: /api/health
    port: 3000
  initialDelaySeconds: 60
  periodSeconds: 30

readinessProbe:
  httpGet:
    path: /api/health
    port: 3000
  initialDelaySeconds: 5
  periodSeconds: 5
```

## Monitoring and Alerting

### Prometheus Configuration

Prometheus scrapes metrics from:
- Application endpoints (`/api/metrics`)
- Kubernetes cluster metrics
- Node metrics (node-exporter)
- Container metrics (cAdvisor)
- Custom application metrics

### Alert Rules

Key alerts configured:
- **Application Down**: Service unavailability
- **High Error Rate**: >10% error rate for 5 minutes
- **High Response Time**: 95th percentile >2 seconds
- **Resource Usage**: CPU/Memory >80%
- **Database Issues**: Connection problems, slow queries
- **Security Events**: Failed logins, suspicious activity

### Grafana Dashboards

Available dashboards:
- **Application Overview**: Request rates, response times, error rates
- **Infrastructure Metrics**: CPU, memory, disk, network
- **Database Performance**: MongoDB operations, connection pools
- **Security Dashboard**: Authentication events, security alerts
- **Business Metrics**: User activity, agent performance

### Setup Script

```bash
# Install monitoring stack
./scripts/setup-monitoring.sh

# Access Grafana
kubectl port-forward svc/grafana 3000:80 -n monitoring

# Access Prometheus
kubectl port-forward svc/prometheus-server 9090:80 -n monitoring
```

## Logging and Observability

### ELK Stack Configuration

1. **Elasticsearch**: Central log storage with index templates
2. **Fluentd**: Log collection and forwarding
3. **Kibana**: Log visualization and analysis

### Log Structure

```json
{
  "@timestamp": "2023-12-01T10:00:00.000Z",
  "level": "info",
  "message": "User authenticated successfully",
  "service": "dev-agency",
  "environment": "production",
  "requestId": "req_123456",
  "userId": "user_789",
  "tenantId": "tenant_456",
  "kubernetes": {
    "namespace": "production",
    "pod": "dev-agency-abc123",
    "container": "dev-agency"
  }
}
```

### Log Categories

- **Application Logs**: Business logic, user actions
- **Security Logs**: Authentication, authorization events
- **Error Logs**: Application errors, exceptions
- **Performance Logs**: Slow queries, high latency events
- **Audit Logs**: System changes, admin actions

### Log Retention Policies

- **Application Logs**: 30 days
- **Security Logs**: 90 days
- **Error Logs**: 60 days
- **Audit Logs**: 1 year

## Deployment Procedures

### Pre-deployment Checklist

- [ ] All tests passing
- [ ] Security scans completed
- [ ] Code review approved
- [ ] Database migrations prepared
- [ ] Rollback plan documented
- [ ] Monitoring alerts configured
- [ ] Stakeholders notified

### Deployment Process

1. **Preparation**
   ```bash
   # Create release branch
   git checkout -b release/v1.2.3
   
   # Update version
   npm version patch
   
   # Create pull request
   gh pr create --title "Release v1.2.3"
   ```

2. **Staging Deployment**
   ```bash
   # Automatic deployment on merge to develop
   # Manual deployment
   ./scripts/deploy.sh staging --tag v1.2.3
   ```

3. **Production Deployment**
   ```bash
   # Create GitHub release
   gh release create v1.2.3 --title "Release v1.2.3"
   
   # Automatic deployment on release
   # Manual deployment
   ./scripts/deploy.sh production --tag v1.2.3
   ```

4. **Post-deployment Verification**
   ```bash
   # Check deployment status
   kubectl get pods -n production
   
   # Verify health checks
   curl -f https://dev-agency.com/api/health
   
   # Monitor metrics
   kubectl port-forward svc/grafana 3000:80 -n monitoring
   ```

### Rollback Procedures

```bash
# Automatic rollback on deployment failure
# Manual rollback
helm rollback dev-agency -n production

# Database rollback (if needed)
kubectl exec -it mongodb-0 -n production -- mongorestore

# Verify rollback
./scripts/health-check.sh production
```

## Troubleshooting

### Common Issues

1. **Pod Startup Failures**
   ```bash
   # Check pod status
   kubectl describe pod <pod-name> -n <namespace>
   
   # Check logs
   kubectl logs <pod-name> -n <namespace>
   
   # Check events
   kubectl get events -n <namespace> --sort-by='.lastTimestamp'
   ```

2. **Database Connection Issues**
   ```bash
   # Check MongoDB status
   kubectl exec -it mongodb-0 -n production -- mongosh --eval "rs.status()"
   
   # Check connection from application
   kubectl exec -it <app-pod> -n production -- curl mongodb:27017
   ```

3. **Performance Issues**
   ```bash
   # Check resource usage
   kubectl top pods -n production
   
   # Check HPA status
   kubectl get hpa -n production
   
   # Check metrics
   kubectl port-forward svc/prometheus-server 9090:80 -n monitoring
   ```

4. **Security Alert Investigations**
   ```bash
   # Check security logs
   kubectl logs -l app=fluentd -n logging | grep -i security
   
   # Access Kibana for detailed analysis
   kubectl port-forward svc/dev-agency-kibana-kb-http 5601:5601 -n logging
   ```

### Debugging Commands

```bash
# Comprehensive cluster status
kubectl get all --all-namespaces

# Resource usage across cluster
kubectl top nodes
kubectl top pods --all-namespaces

# Storage status
kubectl get pv,pvc --all-namespaces

# Network policies
kubectl get networkpolicies --all-namespaces

# Certificate status
kubectl get certificates --all-namespaces
```

## Best Practices

### Development Workflow

1. **Feature Development**
   - Create feature branch from develop
   - Write tests before implementation
   - Follow conventional commit messages
   - Submit pull request with comprehensive description

2. **Code Quality**
   - Maintain >80% test coverage
   - Follow TypeScript strict mode
   - Use ESLint and Prettier for consistency
   - Document complex business logic

3. **Security**
   - Never commit secrets or credentials
   - Use environment variables for configuration
   - Implement proper input validation
   - Follow OWASP security guidelines

### Operations

1. **Monitoring**
   - Set up meaningful alerts
   - Monitor business metrics, not just technical metrics
   - Use dashboards for quick issue identification
   - Regular alert review and optimization

2. **Incident Response**
   - Document incident procedures
   - Maintain runbooks for common issues
   - Practice incident response regularly
   - Conduct post-incident reviews

3. **Capacity Planning**
   - Monitor resource trends
   - Plan for growth and peak usage
   - Regular performance testing
   - Optimize based on real usage patterns

### Security

1. **Access Control**
   - Use principle of least privilege
   - Regular access reviews
   - Multi-factor authentication
   - Audit trails for all administrative actions

2. **Data Protection**
   - Encrypt data at rest and in transit
   - Regular security assessments
   - Backup and disaster recovery testing
   - Compliance with data protection regulations

### Deployment

1. **Release Management**
   - Use semantic versioning
   - Maintain changelog
   - Test in staging before production
   - Blue-green or canary deployments for zero downtime

2. **Configuration Management**
   - Infrastructure as code
   - Environment parity
   - Secret management
   - Configuration validation

---

## Support and Maintenance

For issues and questions:
- **Documentation**: Check this guide and project README
- **Issues**: Create GitHub issues for bugs and feature requests
- **Security**: Report security issues through appropriate channels
- **Emergency**: Follow incident response procedures

## Version History

- **v1.0.0**: Initial CI/CD pipeline implementation
- **v1.1.0**: Added comprehensive monitoring and alerting
- **v1.2.0**: Enhanced security scanning and logging
- **v1.3.0**: Kubernetes deployment automation
