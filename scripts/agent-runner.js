#!/usr/bin/env node

/**
 * Agent Runner - Individual agent execution script
 * Runs a single agent context with specific focus area
 */

const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');

class AgentRunner {
  constructor(agentName, agentConfig, instructions) {
    this.agentName = agentName;
    this.config = JSON.parse(agentConfig);
    this.instructions = instructions;
    this.logFile = path.join(__dirname, `../logs/${agentName}-agent.log`);
    
    // Ensure logs directory exists
    const logsDir = path.dirname(this.logFile);
    if (!fs.existsSync(logsDir)) {
      fs.mkdirSync(logsDir, { recursive: true });
    }
  }

  async run() {
    console.log(`🤖 Running ${this.agentName} agent`);
    console.log(`   Tag: ${this.config.tag}`);
    console.log(`   Focus: ${this.config.focus}`);
    console.log(`   Instructions: ${this.instructions}`);
    
    // Log start time
    this.log(`Agent ${this.agentName} started at ${new Date().toISOString()}`);
    
    try {
      // Execute the agent workflow
      await this.executeWorkflow();
      
      this.log(`Agent ${this.agentName} completed successfully`);
      process.exit(0);
    } catch (error) {
      this.log(`Agent ${this.agentName} failed: ${error.message}`);
      process.exit(1);
    }
  }

  async executeWorkflow() {
    // Step 1: Get next task for this agent's context
    await this.runCommand('task-master', ['next', '--tag', this.config.tag]);
    
    // Step 2: Work on available tasks
    for (const taskId of this.config.tasks) {
      await this.workOnTask(taskId);
    }
    
    // Step 3: Commit progress
    await this.commitProgress();
  }

  async workOnTask(taskId) {
    this.log(`Working on task ${taskId}`);
    
    // Set task to in-progress
    await this.runCommand('task-master', [
      'set-status',
      '--id', taskId,
      '--status', 'in-progress'
    ]);
    
    // Get task details
    const taskDetails = await this.runCommand('task-master', ['show', taskId]);
    
    // This is where Claude Code would be invoked with specific context
    // For now, we'll simulate the work
    this.log(`Task ${taskId} details: ${taskDetails}`);
    
    // Simulate work completion
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    // Mark task as done
    await this.runCommand('task-master', [
      'set-status',
      '--id', taskId,
      '--status', 'done'
    ]);
    
    this.log(`Task ${taskId} completed`);
  }

  async commitProgress() {
    this.log('Committing progress...');
    
    // Add and commit changes
    await this.runCommand('git', ['add', '.']);
    await this.runCommand('git', ['commit', '-m', `feat: ${this.agentName} agent progress - ${this.config.focus}`]);
    
    this.log('Progress committed');
  }

  async runCommand(command, args) {
    return new Promise((resolve, reject) => {
      const child = spawn(command, args, {
        stdio: 'pipe',
        cwd: process.cwd()
      });
      
      let stdout = '';
      let stderr = '';
      
      child.stdout.on('data', (data) => {
        stdout += data.toString();
      });
      
      child.stderr.on('data', (data) => {
        stderr += data.toString();
      });
      
      child.on('close', (code) => {
        if (code === 0) {
          resolve(stdout);
        } else {
          reject(new Error(`Command failed: ${command} ${args.join(' ')}\n${stderr}`));
        }
      });
    });
  }

  log(message) {
    const timestamp = new Date().toISOString();
    const logEntry = `${timestamp} [${this.agentName}] ${message}\n`;
    
    console.log(logEntry.trim());
    fs.appendFileSync(this.logFile, logEntry);
  }
}

// CLI interface
if (require.main === module) {
  const agentName = process.argv[2];
  const agentConfig = process.argv[3];
  const instructions = process.argv[4] || '';
  
  if (!agentName || !agentConfig) {
    console.error('Usage: node agent-runner.js <agent-name> <agent-config> [instructions]');
    process.exit(1);
  }
  
  const runner = new AgentRunner(agentName, agentConfig, instructions);
  runner.run();
}

module.exports = AgentRunner;