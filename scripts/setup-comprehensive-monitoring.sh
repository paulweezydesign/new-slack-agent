#!/bin/bash

# Comprehensive Monitoring Setup Script
# Sets up Prometheus, Grafana, AlertManager, and various exporters

set -euo pipefail

# Configuration
NAMESPACE=${1:-monitoring}
ENVIRONMENT=${2:-production}
SLACK_WEBHOOK_URL=${SLACK_WEBHOOK_URL:-""}
PAGERDUTY_INTEGRATION_KEY=${PAGERDUTY_INTEGRATION_KEY:-""}

echo "Setting up comprehensive monitoring stack..."
echo "Namespace: $NAMESPACE"
echo "Environment: $ENVIRONMENT"

# Create namespace if it doesn't exist
kubectl create namespace $NAMESPACE --dry-run=client -o yaml | kubectl apply -f -

# Add Prometheus Helm repository
helm repo add prometheus-community https://prometheus-community.github.io/helm-charts
helm repo add grafana https://grafana.github.io/helm-charts
helm repo update

echo "Installing kube-prometheus-stack..."

# Create monitoring values file
cat > /tmp/monitoring-values.yaml << EOF
# Prometheus Operator and Prometheus
prometheus:
  enabled: true
  prometheusSpec:
    retention: 30d
    storageSpec:
      volumeClaimTemplate:
        spec:
          storageClassName: fast-ssd
          accessModes: ["ReadWriteOnce"]
          resources:
            requests:
              storage: 50Gi
    resources:
      requests:
        memory: 2Gi
        cpu: 1000m
      limits:
        memory: 4Gi
        cpu: 2000m
    serviceMonitorSelectorNilUsesHelmValues: false
    ruleSelectorNilUsesHelmValues: false
    podMonitorSelectorNilUsesHelmValues: false
    probeSelectorNilUsesHelmValues: false
  ingress:
    enabled: true
    ingressClassName: nginx
    annotations:
      cert-manager.io/cluster-issuer: letsencrypt-prod
      nginx.ingress.kubernetes.io/auth-type: basic
      nginx.ingress.kubernetes.io/auth-secret: monitoring-basic-auth
    hosts:
      - prometheus.dev-agency.com
    tls:
      - secretName: prometheus-tls
        hosts:
          - prometheus.dev-agency.com

# Grafana
grafana:
  enabled: true
  adminPassword: $(openssl rand -base64 32 | tr -d "=+/" | cut -c1-25)
  persistence:
    enabled: true
    storageClassName: fast-ssd
    size: 10Gi
  resources:
    requests:
      memory: 256Mi
      cpu: 100m
    limits:
      memory: 512Mi
      cpu: 200m
  ingress:
    enabled: true
    ingressClassName: nginx
    annotations:
      cert-manager.io/cluster-issuer: letsencrypt-prod
    hosts:
      - grafana.dev-agency.com
    tls:
      - secretName: grafana-tls
        hosts:
          - grafana.dev-agency.com
  sidecar:
    dashboards:
      enabled: true
      searchNamespace: ALL
    datasources:
      enabled: true
      defaultDatasourceEnabled: true
  dashboardProviders:
    dashboardproviders.yaml:
      apiVersion: 1
      providers:
      - name: 'default'
        orgId: 1
        folder: ''
        type: file
        disableDeletion: false
        editable: true
        options:
          path: /var/lib/grafana/dashboards/default

# AlertManager
alertmanager:
  enabled: true
  alertmanagerSpec:
    storage:
      volumeClaimTemplate:
        spec:
          storageClassName: fast-ssd
          accessModes: ["ReadWriteOnce"]
          resources:
            requests:
              storage: 10Gi
    resources:
      requests:
        memory: 256Mi
        cpu: 100m
      limits:
        memory: 512Mi
        cpu: 200m
  config:
    global:
      slack_api_url: '$SLACK_WEBHOOK_URL'
    route:
      group_by: ['alertname', 'cluster', 'service']
      group_wait: 10s
      group_interval: 10s
      repeat_interval: 1h
      receiver: 'web.hook'
      routes:
      - match:
          severity: critical
        receiver: 'critical-alerts'
      - match:
          severity: warning
        receiver: 'warning-alerts'
    receivers:
    - name: 'web.hook'
      slack_configs:
      - channel: '#alerts'
        title: 'Alert'
        text: '{{ range .Alerts }}{{ .Annotations.summary }}{{ end }}'
    - name: 'critical-alerts'
      slack_configs:
      - channel: '#critical-alerts'
        title: 'CRITICAL: {{ .GroupLabels.alertname }}'
        text: '{{ range .Alerts }}{{ .Annotations.summary }}{{ end }}'
        send_resolved: true
      pagerduty_configs:
      - routing_key: '$PAGERDUTY_INTEGRATION_KEY'
        description: '{{ .GroupLabels.alertname }}: {{ .CommonAnnotations.summary }}'
    - name: 'warning-alerts'
      slack_configs:
      - channel: '#alerts'
        title: 'WARNING: {{ .GroupLabels.alertname }}'
        text: '{{ range .Alerts }}{{ .Annotations.summary }}{{ end }}'
        send_resolved: true

# Node Exporter
nodeExporter:
  enabled: true

# kube-state-metrics
kubeStateMetrics:
  enabled: true

# Prometheus Operator
prometheusOperator:
  enabled: true
  resources:
    requests:
      memory: 256Mi
      cpu: 100m
    limits:
      memory: 512Mi
      cpu: 200m
EOF

# Install kube-prometheus-stack
helm upgrade --install kube-prometheus-stack prometheus-community/kube-prometheus-stack \
  --namespace $NAMESPACE \
  --create-namespace \
  --values /tmp/monitoring-values.yaml \
  --wait

echo "Installing additional exporters..."

# MongoDB Exporter
helm upgrade --install mongodb-exporter prometheus-community/prometheus-mongodb-exporter \
  --namespace $NAMESPACE \
  --set mongodb.uri="mongodb://mongodb-user:mongodb-password@mongodb:27017/admin" \
  --set serviceMonitor.enabled=true \
  --wait

# Redis Exporter
helm upgrade --install redis-exporter prometheus-community/prometheus-redis-exporter \
  --namespace $NAMESPACE \
  --set redisAddress="redis://redis:6379" \
  --set serviceMonitor.enabled=true \
  --wait

# NGINX Ingress Controller metrics (if not already enabled)
kubectl patch deployment nginx-ingress-controller -n ingress-nginx -p '{"spec":{"template":{"spec":{"containers":[{"name":"controller","args":["--enable-metrics=true"]}]}}}}'

echo "Creating custom dashboards..."

# Create custom Grafana dashboard for Dev Agency
cat > /tmp/dev-agency-dashboard.json << 'EOF'
{
  "dashboard": {
    "id": null,
    "title": "Dev Agency Application Dashboard",
    "tags": ["dev-agency", "application"],
    "timezone": "browser",
    "panels": [
      {
        "id": 1,
        "title": "HTTP Request Rate",
        "type": "stat",
        "targets": [
          {
            "expr": "sum(rate(http_requests_total{job=\"dev-agency-app\"}[5m]))",
            "legendFormat": "Requests/sec"
          }
        ],
        "gridPos": {"h": 8, "w": 12, "x": 0, "y": 0}
      },
      {
        "id": 2,
        "title": "Error Rate",
        "type": "stat",
        "targets": [
          {
            "expr": "sum(rate(http_requests_total{job=\"dev-agency-app\",status=~\"5..\"}[5m])) / sum(rate(http_requests_total{job=\"dev-agency-app\"}[5m])) * 100",
            "legendFormat": "Error %"
          }
        ],
        "gridPos": {"h": 8, "w": 12, "x": 12, "y": 0}
      },
      {
        "id": 3,
        "title": "Response Time",
        "type": "graph",
        "targets": [
          {
            "expr": "histogram_quantile(0.95, rate(http_request_duration_seconds_bucket{job=\"dev-agency-app\"}[5m]))",
            "legendFormat": "95th percentile"
          },
          {
            "expr": "histogram_quantile(0.50, rate(http_request_duration_seconds_bucket{job=\"dev-agency-app\"}[5m]))",
            "legendFormat": "50th percentile"
          }
        ],
        "gridPos": {"h": 8, "w": 24, "x": 0, "y": 8}
      },
      {
        "id": 4,
        "title": "Active Users",
        "type": "stat",
        "targets": [
          {
            "expr": "websocket_active_connections",
            "legendFormat": "Active Connections"
          }
        ],
        "gridPos": {"h": 8, "w": 12, "x": 0, "y": 16}
      },
      {
        "id": 5,
        "title": "Agent Task Queue",
        "type": "graph",
        "targets": [
          {
            "expr": "agent_task_queue_length",
            "legendFormat": "Queue Length"
          }
        ],
        "gridPos": {"h": 8, "w": 12, "x": 12, "y": 16}
      }
    ],
    "time": {"from": "now-1h", "to": "now"},
    "refresh": "5s"
  }
}
EOF

# Apply the dashboard
kubectl create configmap dev-agency-dashboard \
  --from-file=/tmp/dev-agency-dashboard.json \
  --namespace $NAMESPACE \
  --dry-run=client -o yaml | \
  kubectl label --local -f - grafana_dashboard=1 -o yaml | \
  kubectl apply -f -

echo "Creating custom alert rules..."

# Create additional alert rules for Dev Agency
cat > /tmp/dev-agency-alerts.yaml << EOF
apiVersion: monitoring.coreos.com/v1
kind: PrometheusRule
metadata:
  name: dev-agency-alerts
  namespace: $NAMESPACE
  labels:
    prometheus: kube-prometheus
    role: alert-rules
spec:
  groups:
  - name: dev-agency.rules
    interval: 30s
    rules:
    - alert: DevAgencyHighLatency
      expr: histogram_quantile(0.95, rate(http_request_duration_seconds_bucket{job="dev-agency-app"}[5m])) > 2
      for: 5m
      labels:
        severity: warning
        service: dev-agency
      annotations:
        summary: "Dev Agency application high latency"
        description: "95th percentile latency is above 2 seconds"
        runbook_url: "https://runbooks.dev-agency.com/high-latency"
    
    - alert: DevAgencyHighErrorRate
      expr: (rate(http_requests_total{job="dev-agency-app",status=~"5.."}[5m]) / rate(http_requests_total{job="dev-agency-app"}[5m])) > 0.05
      for: 5m
      labels:
        severity: critical
        service: dev-agency
      annotations:
        summary: "Dev Agency application high error rate"
        description: "Error rate is above 5% for the last 5 minutes"
        runbook_url: "https://runbooks.dev-agency.com/high-error-rate"
    
    - alert: DevAgencyTaskQueueBacklog
      expr: agent_task_queue_length > 50
      for: 5m
      labels:
        severity: warning
        service: dev-agency
      annotations:
        summary: "Dev Agency task queue backlog"
        description: "Agent task queue has more than 50 pending tasks"
        runbook_url: "https://runbooks.dev-agency.com/task-queue-backlog"
    
    - alert: DevAgencyWebSocketConnections
      expr: websocket_active_connections < 1
      for: 10m
      labels:
        severity: warning
        service: dev-agency
      annotations:
        summary: "Dev Agency WebSocket connections low"
        description: "No active WebSocket connections for 10 minutes"
        runbook_url: "https://runbooks.dev-agency.com/websocket-connections"
EOF

kubectl apply -f /tmp/dev-agency-alerts.yaml

echo "Setting up log aggregation..."

# Install Loki for log aggregation
helm repo add grafana https://grafana.github.io/helm-charts
helm upgrade --install loki grafana/loki-stack \
  --namespace $NAMESPACE \
  --set grafana.enabled=false \
  --set prometheus.enabled=false \
  --set loki.persistence.enabled=true \
  --set loki.persistence.storageClassName=fast-ssd \
  --set loki.persistence.size=50Gi \
  --wait

echo "Creating basic auth secret for monitoring access..."

# Create basic auth secret
htpasswd -cb /tmp/auth admin $(openssl rand -base64 32 | tr -d "=+/" | cut -c1-25)
kubectl create secret generic monitoring-basic-auth \
  --from-file=auth=/tmp/auth \
  --namespace $NAMESPACE \
  --dry-run=client -o yaml | kubectl apply -f -

rm /tmp/auth

echo "Setting up backup and restore capabilities..."

# Create backup script
cat > /tmp/backup-monitoring.sh << 'EOF'
#!/bin/bash
set -euo pipefail

NAMESPACE=${1:-monitoring}
BACKUP_DIR=${2:-/backup/monitoring}
DATE=$(date +%Y%m%d-%H%M%S)

echo "Creating backup of monitoring stack..."

mkdir -p $BACKUP_DIR/$DATE

# Backup Prometheus data
kubectl exec -n $NAMESPACE prometheus-kube-prometheus-stack-prometheus-0 -- tar czf - /prometheus | \
  cat > $BACKUP_DIR/$DATE/prometheus-data.tar.gz

# Backup Grafana data
kubectl exec -n $NAMESPACE deployment/kube-prometheus-stack-grafana -- tar czf - /var/lib/grafana | \
  cat > $BACKUP_DIR/$DATE/grafana-data.tar.gz

# Backup AlertManager data
kubectl exec -n $NAMESPACE alertmanager-kube-prometheus-stack-alertmanager-0 -- tar czf - /alertmanager | \
  cat > $BACKUP_DIR/$DATE/alertmanager-data.tar.gz

# Backup Kubernetes manifests
kubectl get all,configmaps,secrets,pv,pvc -n $NAMESPACE -o yaml > $BACKUP_DIR/$DATE/k8s-manifests.yaml

echo "Backup completed: $BACKUP_DIR/$DATE"

# Clean up old backups (keep last 7 days)
find $BACKUP_DIR -type d -mtime +7 -exec rm -rf {} + 2>/dev/null || true
EOF

chmod +x /tmp/backup-monitoring.sh
kubectl create configmap monitoring-backup-script \
  --from-file=/tmp/backup-monitoring.sh \
  --namespace $NAMESPACE

# Create backup CronJob
cat > /tmp/backup-cronjob.yaml << EOF
apiVersion: batch/v1
kind: CronJob
metadata:
  name: monitoring-backup
  namespace: $NAMESPACE
spec:
  schedule: "0 2 * * *"  # Daily at 2 AM
  jobTemplate:
    spec:
      template:
        spec:
          containers:
          - name: backup
            image: bitnami/kubectl:latest
            command:
            - /bin/bash
            - /scripts/backup-monitoring.sh
            - $NAMESPACE
            - /backup/monitoring
            volumeMounts:
            - name: backup-script
              mountPath: /scripts
            - name: backup-storage
              mountPath: /backup
          volumes:
          - name: backup-script
            configMap:
              name: monitoring-backup-script
              defaultMode: 0755
          - name: backup-storage
            persistentVolumeClaim:
              claimName: monitoring-backup-pvc
          restartPolicy: OnFailure
EOF

# Create PVC for backups
cat > /tmp/backup-pvc.yaml << EOF
apiVersion: v1
kind: PersistentVolumeClaim
metadata:
  name: monitoring-backup-pvc
  namespace: $NAMESPACE
spec:
  accessModes:
    - ReadWriteOnce
  storageClassName: fast-ssd
  resources:
    requests:
      storage: 100Gi
EOF

kubectl apply -f /tmp/backup-pvc.yaml
kubectl apply -f /tmp/backup-cronjob.yaml

echo "Monitoring stack setup completed!"
echo ""
echo "Access URLs:"
echo "- Prometheus: https://prometheus.dev-agency.com"
echo "- Grafana: https://grafana.dev-agency.com"
echo "- Default credentials are stored in the cluster secrets"
echo ""
echo "To get Grafana admin password:"
echo "kubectl get secret --namespace $NAMESPACE kube-prometheus-stack-grafana -o jsonpath='{.data.admin-password}' | base64 --decode"
echo ""
echo "To get monitoring basic auth credentials:"
echo "kubectl get secret --namespace $NAMESPACE monitoring-basic-auth -o jsonpath='{.data.auth}' | base64 --decode"

# Clean up temporary files
rm -f /tmp/monitoring-values.yaml /tmp/dev-agency-dashboard.json /tmp/dev-agency-alerts.yaml
rm -f /tmp/backup-monitoring.sh /tmp/backup-cronjob.yaml /tmp/backup-pvc.yaml

echo "Setup completed successfully!"