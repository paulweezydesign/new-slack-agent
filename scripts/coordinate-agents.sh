#!/bin/bash

# Coordinate Parallel Agents Script
# Orchestrates multiple Claude agents working on different aspects of the project

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

echo -e "${BLUE}🚀 Starting Parallel Agent Coordination${NC}"
echo "==============================================="

# Function to log with timestamp
log() {
    echo -e "${GREEN}[$(date '+%Y-%m-%d %H:%M:%S')] $1${NC}"
}

# Function to handle errors
error() {
    echo -e "${RED}[ERROR] $1${NC}"
    exit 1
}

# Check if we're in the right directory
if [ ! -f "CLAUDE.md" ]; then
    error "Not in the correct project directory. Please run from the project root."
fi

# Check if worktrees exist
if [ ! -d "../worktrees" ]; then
    error "Worktrees not found. Please run the setup first."
fi

# Create logs directory
mkdir -p logs

log "Setting up parallel agent coordination..."

# Function to start agent in background
start_agent() {
    local agent_name=$1
    local instructions=$2
    
    log "Starting ${agent_name} agent..."
    
    # Start agent in background with output redirection
    nohup node scripts/parallel-agents.js start "${agent_name}" "${instructions}" \
        > "logs/${agent_name}-output.log" 2>&1 &
    
    local pid=$!
    echo $pid > "logs/${agent_name}.pid"
    
    log "${agent_name} agent started with PID: $pid"
}

# Function to check agent status
check_agent_status() {
    local agent_name=$1
    local pid_file="logs/${agent_name}.pid"
    
    if [ -f "$pid_file" ]; then
        local pid=$(cat "$pid_file")
        if ps -p $pid > /dev/null 2>&1; then
            echo -e "${YELLOW}${agent_name}: RUNNING (PID: $pid)${NC}"
        else
            echo -e "${RED}${agent_name}: STOPPED${NC}"
            rm -f "$pid_file"
        fi
    else
        echo -e "${RED}${agent_name}: NOT STARTED${NC}"
    fi
}

# Function to stop agent
stop_agent() {
    local agent_name=$1
    local pid_file="logs/${agent_name}.pid"
    
    if [ -f "$pid_file" ]; then
        local pid=$(cat "$pid_file")
        if ps -p $pid > /dev/null 2>&1; then
            log "Stopping ${agent_name} agent (PID: $pid)..."
            kill $pid
            rm -f "$pid_file"
        else
            log "${agent_name} agent was already stopped"
            rm -f "$pid_file"
        fi
    else
        log "${agent_name} agent was not running"
    fi
}

# Function to wait for all agents to complete
wait_for_agents() {
    log "Waiting for all agents to complete..."
    
    while true; do
        local running_count=0
        
        for agent in security integrations testing; do
            local pid_file="logs/${agent}.pid"
            if [ -f "$pid_file" ]; then
                local pid=$(cat "$pid_file")
                if ps -p $pid > /dev/null 2>&1; then
                    running_count=$((running_count + 1))
                fi
            fi
        done
        
        if [ $running_count -eq 0 ]; then
            log "All agents have completed"
            break
        else
            log "Still waiting for $running_count agents to complete..."
            sleep 10
        fi
    done
}

# Function to merge branches
merge_branches() {
    log "Merging branches back to main..."
    
    # Switch to main branch
    git checkout master
    
    # Merge security features
    if git show-ref --verify --quiet refs/heads/security-features; then
        log "Merging security-features branch..."
        git merge security-features --no-ff -m "feat: merge security features from parallel development"
    fi
    
    # Merge integrations
    if git show-ref --verify --quiet refs/heads/integrations; then
        log "Merging integrations branch..."
        git merge integrations --no-ff -m "feat: merge integrations from parallel development"
    fi
    
    # Merge testing
    if git show-ref --verify --quiet refs/heads/testing; then
        log "Merging testing branch..."
        git merge testing --no-ff -m "feat: merge testing infrastructure from parallel development"
    fi
    
    log "All branches merged successfully"
}

# Main command handling
case "${1:-help}" in
    "start")
        log "Starting parallel agents..."
        
        # Start security agent
        start_agent "security" "Focus on implementing audit logging, encryption, and security compliance features"
        
        # Start integrations agent
        start_agent "integrations" "Focus on third-party API connectors, webhooks, and integration infrastructure"
        
        # Start testing agent
        start_agent "testing" "Focus on CI/CD pipeline, test automation, and comprehensive testing framework"
        
        log "All agents started. Use 'status' to check progress."
        ;;
        
    "status")
        echo -e "${BLUE}Agent Status:${NC}"
        check_agent_status "security"
        check_agent_status "integrations"
        check_agent_status "testing"
        
        echo -e "\n${BLUE}Recent Logs:${NC}"
        for agent in security integrations testing; do
            if [ -f "logs/${agent}-output.log" ]; then
                echo -e "${YELLOW}${agent}:${NC}"
                tail -n 3 "logs/${agent}-output.log" | sed 's/^/  /'
            fi
        done
        ;;
        
    "stop")
        log "Stopping all agents..."
        stop_agent "security"
        stop_agent "integrations"
        stop_agent "testing"
        log "All agents stopped"
        ;;
        
    "wait")
        wait_for_agents
        ;;
        
    "merge")
        merge_branches
        ;;
        
    "orchestrate")
        log "Running full orchestration workflow..."
        
        # Start agents
        $0 start
        
        # Wait for completion
        wait_for_agents
        
        # Merge results
        merge_branches
        
        log "Orchestration complete!"
        ;;
        
    "help"|*)
        echo -e "${BLUE}Parallel Agent Coordination${NC}"
        echo "Usage: $0 [command]"
        echo ""
        echo "Commands:"
        echo "  start       - Start all parallel agents"
        echo "  status      - Check agent status and recent logs"
        echo "  stop        - Stop all running agents"
        echo "  wait        - Wait for all agents to complete"
        echo "  merge       - Merge all agent branches back to main"
        echo "  orchestrate - Run complete workflow (start → wait → merge)"
        echo "  help        - Show this help message"
        echo ""
        echo "Agents: security, integrations, testing"
        ;;
esac