#!/bin/bash

# Deployment script for Dev Agency Multi-Agent Application
# Usage: ./scripts/deploy.sh [environment] [options]

set -euo pipefail

# Configuration
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(dirname "$SCRIPT_DIR")"
NAMESPACE="dev-agency"
HELM_CHART_PATH="$PROJECT_ROOT/k8s/helm"
TIMEOUT="10m"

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

# Usage function
usage() {
    cat << EOF
Usage: $0 [ENVIRONMENT] [OPTIONS]

ENVIRONMENT:
    staging     Deploy to staging environment
    production  Deploy to production environment
    local       Deploy to local development environment

OPTIONS:
    --dry-run           Show what would be deployed without actually deploying
    --debug             Enable debug output
    --skip-tests        Skip pre-deployment tests
    --force             Force deployment even if checks fail
    --tag TAG           Specify image tag to deploy (default: latest)
    --namespace NS      Override namespace (default: dev-agency)
    --timeout DURATION  Deployment timeout (default: 10m)
    --help              Show this help message

Examples:
    $0 staging
    $0 production --tag v1.2.3
    $0 staging --dry-run --debug
    $0 local --skip-tests
EOF
}

# Parse command line arguments
ENVIRONMENT=""
DRY_RUN=false
DEBUG=false
SKIP_TESTS=false
FORCE=false
IMAGE_TAG="latest"

while [[ $# -gt 0 ]]; do
    case $1 in
        staging|production|local)
            ENVIRONMENT="$1"
            shift
            ;;
        --dry-run)
            DRY_RUN=true
            shift
            ;;
        --debug)
            DEBUG=true
            set -x
            shift
            ;;
        --skip-tests)
            SKIP_TESTS=true
            shift
            ;;
        --force)
            FORCE=true
            shift
            ;;
        --tag)
            IMAGE_TAG="$2"
            shift 2
            ;;
        --namespace)
            NAMESPACE="$2"
            shift 2
            ;;
        --timeout)
            TIMEOUT="$2"
            shift 2
            ;;
        --help)
            usage
            exit 0
            ;;
        *)
            log_error "Unknown option: $1"
            usage
            exit 1
            ;;
    esac
done

# Validate environment
if [[ -z "$ENVIRONMENT" ]]; then
    log_error "Environment must be specified"
    usage
    exit 1
fi

if [[ ! "$ENVIRONMENT" =~ ^(staging|production|local)$ ]]; then
    log_error "Invalid environment: $ENVIRONMENT"
    usage
    exit 1
fi

# Set environment-specific configurations
case $ENVIRONMENT in
    staging)
        NAMESPACE="staging"
        REPLICA_COUNT=1
        INGRESS_HOST="staging.dev-agency.com"
        ;;
    production)
        NAMESPACE="production"
        REPLICA_COUNT=3
        INGRESS_HOST="dev-agency.com"
        ;;
    local)
        NAMESPACE="dev-agency-local"
        REPLICA_COUNT=1
        INGRESS_HOST="localhost"
        ;;
esac

log_info "Starting deployment to $ENVIRONMENT environment"
log_info "Namespace: $NAMESPACE"
log_info "Image tag: $IMAGE_TAG"
log_info "Replica count: $REPLICA_COUNT"

# Check prerequisites
check_prerequisites() {
    log_info "Checking prerequisites..."
    
    # Check if kubectl is installed and configured
    if ! command -v kubectl &> /dev/null; then
        log_error "kubectl is not installed"
        exit 1
    fi
    
    # Check if helm is installed
    if ! command -v helm &> /dev/null; then
        log_error "Helm is not installed"
        exit 1
    fi
    
    # Check if we can connect to the cluster
    if ! kubectl cluster-info &> /dev/null; then
        log_error "Cannot connect to Kubernetes cluster"
        exit 1
    fi
    
    # Check if the Helm chart exists
    if [[ ! -f "$HELM_CHART_PATH/Chart.yaml" ]]; then
        log_error "Helm chart not found at $HELM_CHART_PATH"
        exit 1
    fi
    
    log_success "Prerequisites check passed"
}

# Pre-deployment tests
run_tests() {
    if [[ "$SKIP_TESTS" == true ]]; then
        log_warning "Skipping tests as requested"
        return 0
    fi
    
    log_info "Running pre-deployment tests..."
    
    cd "$PROJECT_ROOT"
    
    # Run linting
    if ! npm run lint; then
        log_error "Linting failed"
        [[ "$FORCE" == false ]] && exit 1
    fi
    
    # Run type checking
    if ! npm run type-check; then
        log_error "Type checking failed"
        [[ "$FORCE" == false ]] && exit 1
    fi
    
    # Run unit tests
    if ! npm run test; then
        log_error "Unit tests failed"
        [[ "$FORCE" == false ]] && exit 1
    fi
    
    # Validate Helm chart
    if ! helm lint "$HELM_CHART_PATH"; then
        log_error "Helm chart validation failed"
        [[ "$FORCE" == false ]] && exit 1
    fi
    
    log_success "Pre-deployment tests passed"
}

# Create namespace if it doesn't exist
create_namespace() {
    log_info "Creating namespace $NAMESPACE if it doesn't exist..."
    
    if ! kubectl get namespace "$NAMESPACE" &> /dev/null; then
        kubectl create namespace "$NAMESPACE"
        log_success "Namespace $NAMESPACE created"
    else
        log_info "Namespace $NAMESPACE already exists"
    fi
}

# Deploy application using Helm
deploy_application() {
    log_info "Deploying application..."
    
    local helm_args=(
        "upgrade" "--install" "dev-agency"
        "$HELM_CHART_PATH"
        "--namespace" "$NAMESPACE"
        "--set" "image.tag=$IMAGE_TAG"
        "--set" "replicaCount=$REPLICA_COUNT"
        "--set" "ingress.hosts[0].host=$INGRESS_HOST"
        "--set" "environment=$ENVIRONMENT"
        "--timeout" "$TIMEOUT"
        "--wait"
    )
    
    # Add environment-specific values
    case $ENVIRONMENT in
        staging)
            helm_args+=("--values" "$HELM_CHART_PATH/values-staging.yaml")
            ;;
        production)
            helm_args+=("--values" "$HELM_CHART_PATH/values-production.yaml")
            ;;
        local)
            helm_args+=("--values" "$HELM_CHART_PATH/values-local.yaml")
            ;;
    esac
    
    if [[ "$DRY_RUN" == true ]]; then
        helm_args+=("--dry-run")
        log_info "Running dry-run deployment..."
    fi
    
    if [[ "$DEBUG" == true ]]; then
        helm_args+=("--debug")
    fi
    
    if helm "${helm_args[@]}"; then
        log_success "Application deployed successfully"
    else
        log_error "Deployment failed"
        exit 1
    fi
}

# Wait for deployment to be ready
wait_for_deployment() {
    if [[ "$DRY_RUN" == true ]]; then
        return 0
    fi
    
    log_info "Waiting for deployment to be ready..."
    
    if kubectl wait --for=condition=available --timeout="$TIMEOUT" deployment/dev-agency -n "$NAMESPACE"; then
        log_success "Deployment is ready"
    else
        log_error "Deployment failed to become ready within timeout"
        
        log_info "Deployment status:"
        kubectl get deployment dev-agency -n "$NAMESPACE"
        
        log_info "Pod status:"
        kubectl get pods -n "$NAMESPACE" -l app.kubernetes.io/name=dev-agency
        
        log_info "Recent events:"
        kubectl get events -n "$NAMESPACE" --sort-by='.lastTimestamp' | tail -10
        
        exit 1
    fi
}

# Run health checks
health_check() {
    if [[ "$DRY_RUN" == true ]]; then
        return 0
    fi
    
    log_info "Running health checks..."
    
    # Wait a bit for the service to be fully ready
    sleep 10
    
    # Get the service URL
    if [[ "$ENVIRONMENT" == "local" ]]; then
        SERVICE_URL="http://localhost:3000"
        # Port forward for local testing
        kubectl port-forward service/dev-agency 3000:80 -n "$NAMESPACE" &
        PORT_FORWARD_PID=$!
        sleep 5
    else
        SERVICE_URL="https://$INGRESS_HOST"
    fi
    
    # Check health endpoint
    for i in {1..5}; do
        if curl -f "$SERVICE_URL/api/health" &> /dev/null; then
            log_success "Health check passed"
            
            # Kill port-forward if running
            [[ -n "${PORT_FORWARD_PID:-}" ]] && kill $PORT_FORWARD_PID
            
            return 0
        fi
        
        log_warning "Health check attempt $i failed, retrying..."
        sleep 10
    done
    
    log_error "Health checks failed"
    
    # Kill port-forward if running
    [[ -n "${PORT_FORWARD_PID:-}" ]] && kill $PORT_FORWARD_PID
    
    exit 1
}

# Rollback function
rollback() {
    log_error "Deployment failed, initiating rollback..."
    
    if helm rollback dev-agency -n "$NAMESPACE"; then
        log_success "Rollback completed successfully"
    else
        log_error "Rollback failed"
    fi
}

# Cleanup function
cleanup() {
    local exit_code=$?
    
    if [[ $exit_code -ne 0 && "$DRY_RUN" == false ]]; then
        rollback
    fi
    
    # Kill port-forward if running
    [[ -n "${PORT_FORWARD_PID:-}" ]] && kill $PORT_FORWARD_PID &> /dev/null
    
    exit $exit_code
}

# Set trap for cleanup
trap cleanup EXIT

# Main deployment flow
main() {
    log_info "Starting deployment process..."
    
    check_prerequisites
    run_tests
    create_namespace
    deploy_application
    wait_for_deployment
    health_check
    
    log_success "Deployment completed successfully!"
    
    # Display useful information
    echo
    log_info "Deployment Information:"
    echo "Environment: $ENVIRONMENT"
    echo "Namespace: $NAMESPACE"
    echo "Image Tag: $IMAGE_TAG"
    echo "Ingress Host: $INGRESS_HOST"
    echo
    log_info "Useful Commands:"
    echo "  View pods: kubectl get pods -n $NAMESPACE"
    echo "  View logs: kubectl logs -f deployment/dev-agency -n $NAMESPACE"
    echo "  View service: kubectl get service dev-agency -n $NAMESPACE"
    echo "  View ingress: kubectl get ingress -n $NAMESPACE"
}

# Run main function
main "$@"