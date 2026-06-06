#!/bin/bash

# Monitoring setup script for Dev Agency Multi-Agent Application
# This script sets up Prometheus, Grafana, and alerting

set -euo pipefail

# Configuration
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(dirname "$SCRIPT_DIR")"
MONITORING_NAMESPACE="monitoring"
APP_NAMESPACE="dev-agency"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Logging functions
log_info() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

log_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

log_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

log_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Check prerequisites
check_prerequisites() {
    log_info "Checking prerequisites..."
    
    if ! command -v kubectl &> /dev/null; then
        log_error "kubectl is not installed"
        exit 1
    fi
    
    if ! command -v helm &> /dev/null; then
        log_error "Helm is not installed"
        exit 1
    fi
    
    if ! kubectl cluster-info &> /dev/null; then
        log_error "Cannot connect to Kubernetes cluster"
        exit 1
    fi
    
    log_success "Prerequisites check passed"
}

# Add Helm repositories
add_helm_repos() {
    log_info "Adding Helm repositories..."
    
    helm repo add prometheus-community https://prometheus-community.github.io/helm-charts
    helm repo add grafana https://grafana.github.io/helm-charts
    helm repo update
    
    log_success "Helm repositories added"
}

# Create monitoring namespace
create_namespace() {
    log_info "Creating monitoring namespace..."
    
    if ! kubectl get namespace "$MONITORING_NAMESPACE" &> /dev/null; then
        kubectl create namespace "$MONITORING_NAMESPACE"
        log_success "Namespace $MONITORING_NAMESPACE created"
    else
        log_info "Namespace $MONITORING_NAMESPACE already exists"
    fi
}

# Install Prometheus
install_prometheus() {
    log_info "Installing Prometheus..."
    
    cat << EOF > /tmp/prometheus-values.yaml
server:
  persistentVolume:
    enabled: true
    size: 20Gi
  retention: "15d"
  
alertmanager:
  enabled: true
  persistentVolume:
    enabled: true
    size: 5Gi

nodeExporter:
  enabled: true

pushgateway:
  enabled: true

serverFiles:
  prometheus.yml:
    global:
      scrape_interval: 15s
      evaluation_interval: 15s
    
    rule_files:
      - "/etc/prometheus/rules/*.yml"
    
    alerting:
      alertmanagers:
        - static_configs:
            - targets:
              - alertmanager:9093
    
    scrape_configs:
      - job_name: 'prometheus'
        static_configs:
          - targets: ['localhost:9090']
      
      - job_name: 'dev-agency-app'
        kubernetes_sd_configs:
          - role: endpoints
            namespaces:
              names:
                - $APP_NAMESPACE
        relabel_configs:
          - source_labels: [__meta_kubernetes_service_name]
            action: keep
            regex: dev-agency
          - source_labels: [__meta_kubernetes_endpoint_port_name]
            action: keep
            regex: http
        metrics_path: /api/metrics
      
      - job_name: 'kubernetes-nodes'
        kubernetes_sd_configs:
          - role: node
        relabel_configs:
          - action: labelmap
            regex: __meta_kubernetes_node_label_(.+)
      
      - job_name: 'kubernetes-pods'
        kubernetes_sd_configs:
          - role: pod
        relabel_configs:
          - source_labels: [__meta_kubernetes_pod_annotation_prometheus_io_scrape]
            action: keep
            regex: true
          - source_labels: [__meta_kubernetes_pod_annotation_prometheus_io_path]
            action: replace
            target_label: __metrics_path__
            regex: (.+)

  rules:
    groups:
      - name: dev-agency.rules
        rules:
          - alert: ApplicationDown
            expr: up{job="dev-agency-app"} == 0
            for: 1m
            labels:
              severity: critical
            annotations:
              summary: "Dev Agency application is down"
              description: "The application has been down for more than 1 minute."
          
          - alert: HighErrorRate
            expr: (rate(http_requests_total{job="dev-agency-app",status=~"5.."}[5m]) / rate(http_requests_total{job="dev-agency-app"}[5m])) > 0.1
            for: 5m
            labels:
              severity: warning
            annotations:
              summary: "High error rate detected"
              description: "Error rate is above 10% for the last 5 minutes."
          
          - alert: HighCPUUsage
            expr: (1 - rate(node_cpu_seconds_total{mode="idle"}[5m])) > 0.8
            for: 5m
            labels:
              severity: warning
            annotations:
              summary: "High CPU usage detected"
              description: "CPU usage is above 80% for the last 5 minutes."
EOF

    helm upgrade --install prometheus prometheus-community/kube-prometheus-stack \
        --namespace "$MONITORING_NAMESPACE" \
        --values /tmp/prometheus-values.yaml \
        --wait
    
    log_success "Prometheus installed"
}

# Install Grafana
install_grafana() {
    log_info "Installing Grafana..."
    
    cat << EOF > /tmp/grafana-values.yaml
adminPassword: admin123

persistence:
  enabled: true
  size: 10Gi

service:
  type: ClusterIP

ingress:
  enabled: true
  hosts:
    - grafana.dev-agency.local
  tls:
    - secretName: grafana-tls
      hosts:
        - grafana.dev-agency.local

datasources:
  datasources.yaml:
    apiVersion: 1
    datasources:
      - name: Prometheus
        type: prometheus
        url: http://prometheus-server:80
        access: proxy
        isDefault: true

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

dashboards:
  default:
    dev-agency:
      gnetId: 1860
      revision: 23
      datasource: Prometheus
    
    kubernetes-cluster:
      gnetId: 7249
      revision: 1
      datasource: Prometheus
    
    node-exporter:
      gnetId: 1860
      revision: 23
      datasource: Prometheus

sidecar:
  dashboards:
    enabled: true
    label: grafana_dashboard
  datasources:
    enabled: true
    label: grafana_datasource
EOF

    helm upgrade --install grafana grafana/grafana \
        --namespace "$MONITORING_NAMESPACE" \
        --values /tmp/grafana-values.yaml \
        --wait
    
    log_success "Grafana installed"
}

# Configure ServiceMonitor for the application
configure_service_monitor() {
    log_info "Configuring ServiceMonitor for application..."
    
    cat << EOF | kubectl apply -f -
apiVersion: monitoring.coreos.com/v1
kind: ServiceMonitor
metadata:
  name: dev-agency-monitor
  namespace: $MONITORING_NAMESPACE
  labels:
    app: dev-agency
spec:
  selector:
    matchLabels:
      app.kubernetes.io/name: dev-agency
  namespaceSelector:
    matchNames:
      - $APP_NAMESPACE
  endpoints:
    - port: http
      path: /api/metrics
      interval: 30s
      scrapeTimeout: 10s
EOF

    log_success "ServiceMonitor configured"
}

# Install Alertmanager configuration
configure_alertmanager() {
    log_info "Configuring Alertmanager..."
    
    cat << EOF | kubectl apply -f -
apiVersion: v1
kind: Secret
metadata:
  name: alertmanager-config
  namespace: $MONITORING_NAMESPACE
stringData:
  alertmanager.yml: |
    global:
      smtp_smarthost: 'localhost:587'
      smtp_from: 'alerts@dev-agency.com'
    
    route:
      group_by: ['alertname']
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
        webhook_configs:
          - url: 'http://localhost:5001/'
      
      - name: 'critical-alerts'
        email_configs:
          - to: 'critical@dev-agency.com'
            subject: 'CRITICAL: {{ .GroupLabels.alertname }}'
            body: |
              {{ range .Alerts }}
              Alert: {{ .Annotations.summary }}
              Description: {{ .Annotations.description }}
              {{ end }}
        slack_configs:
          - api_url: 'YOUR_SLACK_WEBHOOK_URL'
            channel: '#alerts'
            title: 'CRITICAL Alert'
            text: '{{ range .Alerts }}{{ .Annotations.summary }}{{ end }}'
      
      - name: 'warning-alerts'
        email_configs:
          - to: 'warnings@dev-agency.com'
            subject: 'WARNING: {{ .GroupLabels.alertname }}'
            body: |
              {{ range .Alerts }}
              Alert: {{ .Annotations.summary }}
              Description: {{ .Annotations.description }}
              {{ end }}
    
    inhibit_rules:
      - source_match:
          severity: 'critical'
        target_match:
          severity: 'warning'
        equal: ['alertname', 'dev', 'instance']
EOF

    log_success "Alertmanager configured"
}

# Create custom dashboard
create_custom_dashboard() {
    log_info "Creating custom dashboard..."
    
    kubectl create configmap dev-agency-dashboard \
        --from-file="$PROJECT_ROOT/monitoring/grafana/provisioning/dashboards/dev-agency-dashboard.json" \
        --namespace "$MONITORING_NAMESPACE" \
        --dry-run=client -o yaml | kubectl apply -f -
    
    # Label the configmap for Grafana sidecar
    kubectl label configmap dev-agency-dashboard \
        grafana_dashboard=1 \
        --namespace "$MONITORING_NAMESPACE"
    
    log_success "Custom dashboard created"
}

# Setup log aggregation with Fluent Bit
setup_log_aggregation() {
    log_info "Setting up log aggregation with Fluent Bit..."
    
    helm repo add fluent https://fluent.github.io/helm-charts
    helm repo update
    
    cat << EOF > /tmp/fluent-bit-values.yaml
config:
  inputs: |
    [INPUT]
        Name tail
        Path /var/log/containers/*dev-agency*.log
        Parser docker
        Tag kube.*
        Refresh_Interval 5
        Mem_Buf_Limit 50MB
        Skip_Long_Lines On
    
    [INPUT]
        Name systemd
        Tag host.*
        Systemd_Filter _SYSTEMD_UNIT=kubelet.service
        Read_From_Tail On
  
  filters: |
    [FILTER]
        Name kubernetes
        Match kube.*
        Merge_Log On
        Keep_Log Off
        K8S-Logging.Parser On
        K8S-Logging.Exclude On
  
  outputs: |
    [OUTPUT]
        Name forward
        Match *
        Host fluentd.logging.svc.cluster.local
        Port 24224
        Shared_Key secret
    
    [OUTPUT]
        Name stdout
        Match *
        Format json_lines

tolerations:
  - key: node-role.kubernetes.io/master
    operator: Exists
    effect: NoSchedule

daemonset:
  enabled: true
EOF

    helm upgrade --install fluent-bit fluent/fluent-bit \
        --namespace "$MONITORING_NAMESPACE" \
        --values /tmp/fluent-bit-values.yaml \
        --wait
    
    log_success "Log aggregation configured"
}

# Display access information
display_access_info() {
    log_info "Monitoring setup completed!"
    echo
    log_info "Access Information:"
    
    # Get Grafana admin password
    GRAFANA_PASSWORD=$(kubectl get secret --namespace "$MONITORING_NAMESPACE" grafana -o jsonpath="{.data.admin-password}" | base64 --decode)
    
    echo "Grafana:"
    echo "  URL: http://localhost:3000 (after port-forward)"
    echo "  Username: admin"
    echo "  Password: $GRAFANA_PASSWORD"
    echo "  Port-forward command: kubectl port-forward svc/grafana 3000:80 -n $MONITORING_NAMESPACE"
    echo
    
    echo "Prometheus:"
    echo "  URL: http://localhost:9090 (after port-forward)"
    echo "  Port-forward command: kubectl port-forward svc/prometheus-server 9090:80 -n $MONITORING_NAMESPACE"
    echo
    
    echo "Alertmanager:"
    echo "  URL: http://localhost:9093 (after port-forward)"
    echo "  Port-forward command: kubectl port-forward svc/prometheus-alertmanager 9093:80 -n $MONITORING_NAMESPACE"
    echo
    
    log_info "Useful Commands:"
    echo "  View monitoring pods: kubectl get pods -n $MONITORING_NAMESPACE"
    echo "  View services: kubectl get svc -n $MONITORING_NAMESPACE"
    echo "  View ServiceMonitors: kubectl get servicemonitor -n $MONITORING_NAMESPACE"
    echo "  View PrometheusRules: kubectl get prometheusrule -n $MONITORING_NAMESPACE"
}

# Main function
main() {
    log_info "Starting monitoring setup..."
    
    check_prerequisites
    add_helm_repos
    create_namespace
    install_prometheus
    install_grafana
    configure_service_monitor
    configure_alertmanager
    create_custom_dashboard
    setup_log_aggregation
    display_access_info
    
    log_success "Monitoring setup completed successfully!"
}

# Cleanup function
cleanup() {
    rm -f /tmp/prometheus-values.yaml /tmp/grafana-values.yaml /tmp/fluent-bit-values.yaml
}

# Set trap for cleanup
trap cleanup EXIT

# Run main function
main "$@"