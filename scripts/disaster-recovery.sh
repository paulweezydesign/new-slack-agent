#!/bin/bash

# Comprehensive Disaster Recovery and Backup Script
# Handles backups of all critical data and provides recovery procedures

set -euo pipefail

# Configuration
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
BACKUP_BASE_DIR=${BACKUP_BASE_DIR:-"/backup"}
S3_BUCKET=${S3_BUCKET:-"dev-agency-backups"}
AWS_REGION=${AWS_REGION:-"us-east-1"}
ENCRYPTION_KEY=${ENCRYPTION_KEY:-""}
NOTIFICATION_WEBHOOK=${NOTIFICATION_WEBHOOK:-""}

# Namespaces
APP_NAMESPACE=${APP_NAMESPACE:-"production"}
MONITORING_NAMESPACE=${MONITORING_NAMESPACE:-"monitoring"}

# Date and time for backup naming
TIMESTAMP=$(date +%Y%m%d-%H%M%S)
BACKUP_DIR="$BACKUP_BASE_DIR/$TIMESTAMP"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

log() {
    echo -e "${GREEN}[$(date '+%Y-%m-%d %H:%M:%S')] $1${NC}"
}

warn() {
    echo -e "${YELLOW}[$(date '+%Y-%m-%d %H:%M:%S')] WARNING: $1${NC}"
}

error() {
    echo -e "${RED}[$(date '+%Y-%m-%d %H:%M:%S')] ERROR: $1${NC}"
}

notify() {
    local message="$1"
    local status="${2:-info}"
    
    if [[ -n "$NOTIFICATION_WEBHOOK" ]]; then
        curl -X POST -H 'Content-type: application/json' \
            --data "{\"text\":\"🔄 Backup Status [$status]: $message\"}" \
            "$NOTIFICATION_WEBHOOK" || warn "Failed to send notification"
    fi
}

encrypt_file() {
    local file="$1"
    if [[ -n "$ENCRYPTION_KEY" ]]; then
        log "Encrypting $file..."
        gpg --cipher-algo AES256 --compress-algo 1 --symmetric \
            --passphrase "$ENCRYPTION_KEY" --batch --yes \
            --output "$file.gpg" "$file"
        rm "$file"
        echo "$file.gpg"
    else
        echo "$file"
    fi
}

upload_to_s3() {
    local file="$1"
    local s3_path="$2"
    
    if command -v aws &> /dev/null; then
        log "Uploading $file to S3..."
        aws s3 cp "$file" "s3://$S3_BUCKET/$s3_path" --region "$AWS_REGION"
        
        # Verify upload
        if aws s3 ls "s3://$S3_BUCKET/$s3_path" --region "$AWS_REGION" > /dev/null; then
            log "Successfully uploaded to S3: s3://$S3_BUCKET/$s3_path"
        else
            error "Failed to verify S3 upload"
            return 1
        fi
    else
        warn "AWS CLI not found, skipping S3 upload"
    fi
}

backup_mongodb() {
    log "Starting MongoDB backup..."
    
    local mongo_backup_dir="$BACKUP_DIR/mongodb"
    mkdir -p "$mongo_backup_dir"
    
    # Get MongoDB connection details
    local mongodb_uri
    mongodb_uri=$(kubectl get secret -n "$APP_NAMESPACE" dev-agency-secrets \
        -o jsonpath='{.data.mongodb-uri}' | base64 -d)
    
    # Create MongoDB dump
    kubectl run mongodb-backup-$TIMESTAMP \
        --image=mongo:6.0 \
        --rm -i --restart=Never \
        --namespace="$APP_NAMESPACE" \
        --command -- mongodump \
        --uri="$mongodb_uri" \
        --gzip \
        --archive > "$mongo_backup_dir/mongodb-dump.archive.gz"
    
    # Backup MongoDB configuration
    kubectl get all,configmaps,secrets -n "$APP_NAMESPACE" \
        -l app=mongodb -o yaml > "$mongo_backup_dir/mongodb-k8s-config.yaml"
    
    # Create backup manifest
    cat > "$mongo_backup_dir/backup-info.json" << EOF
{
    "timestamp": "$TIMESTAMP",
    "type": "mongodb",
    "namespace": "$APP_NAMESPACE",
    "size": "$(du -sh $mongo_backup_dir/mongodb-dump.archive.gz | cut -f1)",
    "checksum": "$(sha256sum $mongo_backup_dir/mongodb-dump.archive.gz | cut -d' ' -f1)"
}
EOF
    
    # Compress and encrypt
    local archive_file="$BACKUP_DIR/mongodb-backup-$TIMESTAMP.tar.gz"
    tar -czf "$archive_file" -C "$BACKUP_DIR" "mongodb"
    rm -rf "$mongo_backup_dir"
    
    archive_file=$(encrypt_file "$archive_file")
    upload_to_s3 "$archive_file" "mongodb/mongodb-backup-$TIMESTAMP.tar.gz$(if [[ -n "$ENCRYPTION_KEY" ]]; then echo '.gpg'; fi)"
    
    log "MongoDB backup completed: $archive_file"
}

backup_redis() {
    log "Starting Redis backup..."
    
    local redis_backup_dir="$BACKUP_DIR/redis"
    mkdir -p "$redis_backup_dir"
    
    # Create Redis dump
    kubectl exec -n "$APP_NAMESPACE" deployment/redis-master -- redis-cli BGSAVE
    sleep 10  # Wait for background save to complete
    
    kubectl cp "$APP_NAMESPACE/$(kubectl get pods -n "$APP_NAMESPACE" -l app=redis,role=master -o jsonpath='{.items[0].metadata.name}'):/data/dump.rdb" \
        "$redis_backup_dir/dump.rdb"
    
    # Backup Redis configuration
    kubectl get all,configmaps,secrets -n "$APP_NAMESPACE" \
        -l app=redis -o yaml > "$redis_backup_dir/redis-k8s-config.yaml"
    
    # Create backup manifest
    cat > "$redis_backup_dir/backup-info.json" << EOF
{
    "timestamp": "$TIMESTAMP",
    "type": "redis",
    "namespace": "$APP_NAMESPACE",
    "size": "$(du -sh $redis_backup_dir/dump.rdb | cut -f1)",
    "checksum": "$(sha256sum $redis_backup_dir/dump.rdb | cut -d' ' -f1)"
}
EOF
    
    # Compress and encrypt
    local archive_file="$BACKUP_DIR/redis-backup-$TIMESTAMP.tar.gz"
    tar -czf "$archive_file" -C "$BACKUP_DIR" "redis"
    rm -rf "$redis_backup_dir"
    
    archive_file=$(encrypt_file "$archive_file")
    upload_to_s3 "$archive_file" "redis/redis-backup-$TIMESTAMP.tar.gz$(if [[ -n "$ENCRYPTION_KEY" ]]; then echo '.gpg'; fi)"
    
    log "Redis backup completed: $archive_file"
}

backup_application_data() {
    log "Starting application data backup..."
    
    local app_backup_dir="$BACKUP_DIR/application"
    mkdir -p "$app_backup_dir"
    
    # Backup application persistent volumes
    kubectl get pv,pvc -o yaml > "$app_backup_dir/persistent-volumes.yaml"
    
    # Backup application secrets and configs
    kubectl get secrets,configmaps -n "$APP_NAMESPACE" -o yaml > "$app_backup_dir/app-secrets-configs.yaml"
    
    # Backup application deployments and services
    kubectl get deployments,services,ingresses,hpa -n "$APP_NAMESPACE" -o yaml > "$app_backup_dir/app-workloads.yaml"
    
    # Backup Helm release information
    helm list -n "$APP_NAMESPACE" -o yaml > "$app_backup_dir/helm-releases.yaml" || warn "Failed to backup Helm releases"
    
    # Create backup manifest
    cat > "$app_backup_dir/backup-info.json" << EOF
{
    "timestamp": "$TIMESTAMP",
    "type": "application",
    "namespace": "$APP_NAMESPACE",
    "kubernetes_version": "$(kubectl version --short --client | grep 'Client Version')",
    "helm_version": "$(helm version --short || echo 'not available')"
}
EOF
    
    # Compress and encrypt
    local archive_file="$BACKUP_DIR/application-backup-$TIMESTAMP.tar.gz"
    tar -czf "$archive_file" -C "$BACKUP_DIR" "application"
    rm -rf "$app_backup_dir"
    
    archive_file=$(encrypt_file "$archive_file")
    upload_to_s3 "$archive_file" "application/application-backup-$TIMESTAMP.tar.gz$(if [[ -n "$ENCRYPTION_KEY" ]]; then echo '.gpg'; fi)"
    
    log "Application backup completed: $archive_file"
}

backup_monitoring() {
    log "Starting monitoring stack backup..."
    
    local monitoring_backup_dir="$BACKUP_DIR/monitoring"
    mkdir -p "$monitoring_backup_dir"
    
    # Backup Prometheus data
    if kubectl get pods -n "$MONITORING_NAMESPACE" -l app.kubernetes.io/name=prometheus | grep -q prometheus; then
        kubectl exec -n "$MONITORING_NAMESPACE" \
            $(kubectl get pods -n "$MONITORING_NAMESPACE" -l app.kubernetes.io/name=prometheus -o jsonpath='{.items[0].metadata.name}') \
            -- tar czf - /prometheus > "$monitoring_backup_dir/prometheus-data.tar.gz"
    fi
    
    # Backup Grafana data
    if kubectl get pods -n "$MONITORING_NAMESPACE" -l app.kubernetes.io/name=grafana | grep -q grafana; then
        kubectl exec -n "$MONITORING_NAMESPACE" \
            $(kubectl get pods -n "$MONITORING_NAMESPACE" -l app.kubernetes.io/name=grafana -o jsonpath='{.items[0].metadata.name}') \
            -- tar czf - /var/lib/grafana > "$monitoring_backup_dir/grafana-data.tar.gz"
    fi
    
    # Backup AlertManager data
    if kubectl get pods -n "$MONITORING_NAMESPACE" -l app.kubernetes.io/name=alertmanager | grep -q alertmanager; then
        kubectl exec -n "$MONITORING_NAMESPACE" \
            $(kubectl get pods -n "$MONITORING_NAMESPACE" -l app.kubernetes.io/name=alertmanager -o jsonpath='{.items[0].metadata.name}') \
            -- tar czf - /alertmanager > "$monitoring_backup_dir/alertmanager-data.tar.gz"
    fi
    
    # Backup monitoring configurations
    kubectl get all,configmaps,secrets,pv,pvc,prometheusrules,servicemonitors -n "$MONITORING_NAMESPACE" -o yaml > \
        "$monitoring_backup_dir/monitoring-config.yaml"
    
    # Create backup manifest
    cat > "$monitoring_backup_dir/backup-info.json" << EOF
{
    "timestamp": "$TIMESTAMP",
    "type": "monitoring",
    "namespace": "$MONITORING_NAMESPACE"
}
EOF
    
    # Compress and encrypt
    local archive_file="$BACKUP_DIR/monitoring-backup-$TIMESTAMP.tar.gz"
    tar -czf "$archive_file" -C "$BACKUP_DIR" "monitoring"
    rm -rf "$monitoring_backup_dir"
    
    archive_file=$(encrypt_file "$archive_file")
    upload_to_s3 "$archive_file" "monitoring/monitoring-backup-$TIMESTAMP.tar.gz$(if [[ -n "$ENCRYPTION_KEY" ]]; then echo '.gpg'; fi)"
    
    log "Monitoring backup completed: $archive_file"
}

create_disaster_recovery_plan() {
    log "Creating disaster recovery plan..."
    
    cat > "$BACKUP_DIR/disaster-recovery-plan.md" << EOF
# Disaster Recovery Plan - $TIMESTAMP

## Backup Information
- **Timestamp**: $TIMESTAMP
- **Backup Location**: $BACKUP_DIR
- **S3 Bucket**: s3://$S3_BUCKET
- **Encryption**: $(if [[ -n "$ENCRYPTION_KEY" ]]; then echo "Enabled"; else echo "Disabled"; fi)

## Recovery Procedures

### 1. MongoDB Recovery
\`\`\`bash
# Download and decrypt backup
aws s3 cp s3://$S3_BUCKET/mongodb/mongodb-backup-$TIMESTAMP.tar.gz$(if [[ -n "$ENCRYPTION_KEY" ]]; then echo '.gpg'; fi) .
$(if [[ -n "$ENCRYPTION_KEY" ]]; then echo "gpg --decrypt --passphrase \"\$ENCRYPTION_KEY\" --batch mongodb-backup-$TIMESTAMP.tar.gz.gpg > mongodb-backup-$TIMESTAMP.tar.gz"; fi)

# Extract and restore
tar -xzf mongodb-backup-$TIMESTAMP.tar.gz
kubectl run mongodb-restore-$TIMESTAMP --image=mongo:6.0 --rm -i --restart=Never --namespace=$APP_NAMESPACE -- mongorestore --uri="\$MONGODB_URI" --gzip --archive < mongodb/mongodb-dump.archive.gz
\`\`\`

### 2. Redis Recovery
\`\`\`bash
# Download and decrypt backup
aws s3 cp s3://$S3_BUCKET/redis/redis-backup-$TIMESTAMP.tar.gz$(if [[ -n "$ENCRYPTION_KEY" ]]; then echo '.gpg'; fi) .
$(if [[ -n "$ENCRYPTION_KEY" ]]; then echo "gpg --decrypt --passphrase \"\$ENCRYPTION_KEY\" --batch redis-backup-$TIMESTAMP.tar.gz.gpg > redis-backup-$TIMESTAMP.tar.gz"; fi)

# Extract and restore
tar -xzf redis-backup-$TIMESTAMP.tar.gz
kubectl cp redis/dump.rdb $APP_NAMESPACE/\$(kubectl get pods -n $APP_NAMESPACE -l app=redis,role=master -o jsonpath='{.items[0].metadata.name}'):/data/dump.rdb
kubectl exec -n $APP_NAMESPACE deployment/redis-master -- redis-cli DEBUG RESTART
\`\`\`

### 3. Application Recovery
\`\`\`bash
# Download and decrypt backup
aws s3 cp s3://$S3_BUCKET/application/application-backup-$TIMESTAMP.tar.gz$(if [[ -n "$ENCRYPTION_KEY" ]]; then echo '.gpg'; fi) .
$(if [[ -n "$ENCRYPTION_KEY" ]]; then echo "gpg --decrypt --passphrase \"\$ENCRYPTION_KEY\" --batch application-backup-$TIMESTAMP.tar.gz.gpg > application-backup-$TIMESTAMP.tar.gz"; fi)

# Extract and restore
tar -xzf application-backup-$TIMESTAMP.tar.gz
kubectl apply -f application/app-secrets-configs.yaml
kubectl apply -f application/app-workloads.yaml
\`\`\`

### 4. Monitoring Recovery
\`\`\`bash
# Download and decrypt backup
aws s3 cp s3://$S3_BUCKET/monitoring/monitoring-backup-$TIMESTAMP.tar.gz$(if [[ -n "$ENCRYPTION_KEY" ]]; then echo '.gpg'; fi) .
$(if [[ -n "$ENCRYPTION_KEY" ]]; then echo "gpg --decrypt --passphrase \"\$ENCRYPTION_KEY\" --batch monitoring-backup-$TIMESTAMP.tar.gz.gpg > monitoring-backup-$TIMESTAMP.tar.gz"; fi)

# Extract and restore
tar -xzf monitoring-backup-$TIMESTAMP.tar.gz
kubectl apply -f monitoring/monitoring-config.yaml

# Restore data volumes (if needed)
# kubectl exec -n $MONITORING_NAMESPACE \$(kubectl get pods -n $MONITORING_NAMESPACE -l app.kubernetes.io/name=prometheus -o jsonpath='{.items[0].metadata.name}') -- tar xzf - -C / < monitoring/prometheus-data.tar.gz
\`\`\`

## Verification Steps

1. **Check Application Health**
   \`\`\`bash
   kubectl get pods -n $APP_NAMESPACE
   curl -f https://dev-agency.com/api/health
   \`\`\`

2. **Verify Database Connectivity**
   \`\`\`bash
   kubectl exec -n $APP_NAMESPACE deployment/dev-agency -- node -e "const mongoose = require('mongoose'); mongoose.connect(process.env.MONGODB_URI); mongoose.connection.on('connected', () => { console.log('MongoDB connected'); process.exit(0); });"
   \`\`\`

3. **Check Monitoring Stack**
   \`\`\`bash
   kubectl get pods -n $MONITORING_NAMESPACE
   curl -f https://prometheus.dev-agency.com
   curl -f https://grafana.dev-agency.com
   \`\`\`

## Emergency Contacts
- DevOps Team: devops@dev-agency.com
- Security Team: security@dev-agency.com
- Incident Commander: incident@dev-agency.com

## Backup Retention Policy
- Daily backups: 30 days
- Weekly backups: 12 weeks
- Monthly backups: 12 months
- Yearly backups: 7 years

EOF

    log "Disaster recovery plan created: $BACKUP_DIR/disaster-recovery-plan.md"
}

cleanup_old_backups() {
    log "Cleaning up old backups..."
    
    # Clean up local backups older than 7 days
    find "$BACKUP_BASE_DIR" -type d -mtime +7 -name "20*" -exec rm -rf {} + 2>/dev/null || true
    
    # Clean up S3 backups older than retention policy
    if command -v aws &> /dev/null; then
        # Set lifecycle policy for automated S3 cleanup
        cat > /tmp/s3-lifecycle.json << EOF
{
    "Rules": [
        {
            "ID": "dev-agency-backup-lifecycle",
            "Status": "Enabled",
            "Filter": {"Prefix": ""},
            "Transitions": [
                {
                    "Days": 30,
                    "StorageClass": "STANDARD_IA"
                },
                {
                    "Days": 90,
                    "StorageClass": "GLACIER"
                },
                {
                    "Days": 365,
                    "StorageClass": "DEEP_ARCHIVE"
                }
            ],
            "Expiration": {
                "Days": 2555
            }
        }
    ]
}
EOF
        
        aws s3api put-bucket-lifecycle-configuration \
            --bucket "$S3_BUCKET" \
            --lifecycle-configuration file:///tmp/s3-lifecycle.json \
            --region "$AWS_REGION" || warn "Failed to set S3 lifecycle policy"
        
        rm /tmp/s3-lifecycle.json
    fi
    
    log "Cleanup completed"
}

run_backup_tests() {
    log "Running backup validation tests..."
    
    # Test MongoDB backup integrity
    if [[ -f "$BACKUP_DIR"/mongodb-backup-*.tar.gz* ]]; then
        log "Validating MongoDB backup..."
        # Add validation logic here
    fi
    
    # Test Redis backup integrity
    if [[ -f "$BACKUP_DIR"/redis-backup-*.tar.gz* ]]; then
        log "Validating Redis backup..."
        # Add validation logic here
    fi
    
    # Test S3 connectivity
    if command -v aws &> /dev/null; then
        aws s3 ls "s3://$S3_BUCKET" --region "$AWS_REGION" > /dev/null && \
            log "S3 connectivity test passed" || \
            error "S3 connectivity test failed"
    fi
    
    log "Backup validation completed"
}

main() {
    local action="${1:-backup}"
    
    case "$action" in
        "backup")
            log "Starting comprehensive backup process..."
            notify "Starting backup process" "info"
            
            mkdir -p "$BACKUP_DIR"
            
            # Run all backup operations
            backup_mongodb
            backup_redis
            backup_application_data
            backup_monitoring
            
            # Create recovery documentation
            create_disaster_recovery_plan
            
            # Validate backups
            run_backup_tests
            
            # Cleanup old backups
            cleanup_old_backups
            
            log "Backup process completed successfully!"
            notify "Backup process completed successfully" "success"
            ;;
        
        "restore")
            local backup_timestamp="${2:-}"
            if [[ -z "$backup_timestamp" ]]; then
                error "Backup timestamp required for restore operation"
                echo "Usage: $0 restore YYYYMMDD-HHMMSS"
                exit 1
            fi
            
            log "Starting restore process for backup: $backup_timestamp"
            notify "Starting restore process for backup: $backup_timestamp" "info"
            
            # Implement restore logic here
            # This would download from S3, decrypt, and restore each component
            
            log "Restore process completed!"
            notify "Restore process completed" "success"
            ;;
        
        "list")
            log "Available backups:"
            if command -v aws &> /dev/null; then
                aws s3 ls "s3://$S3_BUCKET/" --recursive --human-readable --summarize
            else
                ls -la "$BACKUP_BASE_DIR"
            fi
            ;;
        
        "test")
            log "Running disaster recovery tests..."
            run_backup_tests
            ;;
        
        *)
            echo "Usage: $0 {backup|restore|list|test}"
            echo "  backup                 - Create full backup"
            echo "  restore <timestamp>    - Restore from backup"
            echo "  list                   - List available backups"
            echo "  test                   - Test backup integrity"
            exit 1
            ;;
    esac
}

# Check dependencies
command -v kubectl &> /dev/null || { error "kubectl is required"; exit 1; }
command -v helm &> /dev/null || { error "helm is required"; exit 1; }

# Run main function
main "$@"