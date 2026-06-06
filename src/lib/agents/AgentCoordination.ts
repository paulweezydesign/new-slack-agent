// @ts-nocheck
import { EventEmitter } from 'events';
import { agentCommunication, MessageType, MessagePriority, type AgentMessage } from './AgentCommunication';
import type { BaseAgent } from './BaseAgent';

export interface CoordinationEvent {
  id: string;
  type: CoordinationEventType;
  initiator: string;
  participants: string[];
  timestamp: Date;
  data: any;
  status: CoordinationStatus;
  deadline?: Date;
  priority: CoordinationPriority;
}

export enum CoordinationEventType {
  SYNCHRONIZATION_POINT = 'synchronization_point',
  RESOURCE_LOCK = 'resource_lock',
  RESOURCE_UNLOCK = 'resource_unlock',
  BARRIER_WAIT = 'barrier_wait',
  CONSENSUS_REQUEST = 'consensus_request',
  LEADER_ELECTION = 'leader_election',
  COORDINATION_HANDOFF = 'coordination_handoff',
  DEADLOCK_DETECTION = 'deadlock_detection',
  RECOVERY_INITIATION = 'recovery_initiation'
}

export enum CoordinationStatus {
  PENDING = 'pending',
  IN_PROGRESS = 'in_progress',
  COMPLETED = 'completed',
  FAILED = 'failed',
  TIMEOUT = 'timeout'
}

export enum CoordinationPriority {
  LOW = 'low',
  MEDIUM = 'medium',
  HIGH = 'high',
  CRITICAL = 'critical'
}

export interface SynchronizationPoint {
  id: string;
  name: string;
  requiredParticipants: string[];
  arrivedParticipants: Set<string>;
  waitingParticipants: Set<string>;
  barrier: boolean;
  timeout?: number;
  callback?: (participants: string[]) => Promise<void>;
  metadata?: Record<string, any>;
}

export interface ResourceLock {
  id: string;
  resourceId: string;
  holderId: string;
  type: LockType;
  acquired: Date;
  ttl?: number;
  waitQueue: Array<{
    agentId: string;
    requested: Date;
    priority: CoordinationPriority;
  }>;
  metadata?: Record<string, any>;
}

export enum LockType {
  SHARED = 'shared',
  EXCLUSIVE = 'exclusive'
}

export interface ConsensusRequest {
  id: string;
  question: string;
  options: string[];
  participants: string[];
  votes: Map<string, string>;
  threshold: number; // Percentage needed for consensus
  deadline?: Date;
  result?: string;
  status: CoordinationStatus;
}

export interface LeaderElection {
  id: string;
  candidates: string[];
  votes: Map<string, string>;
  leader?: string;
  term: number;
  status: CoordinationStatus;
  metadata?: Record<string, any>;
}

export interface DeadlockDetection {
  id: string;
  detectedAt: Date;
  involvedAgents: string[];
  involvedResources: string[];
  resolutionStrategy: DeadlockResolutionStrategy;
  resolved: boolean;
}

export enum DeadlockResolutionStrategy {
  TIMEOUT = 'timeout',
  PRIORITY_BASED = 'priority_based',
  RESOURCE_PREEMPTION = 'resource_preemption',
  TRANSACTION_ROLLBACK = 'transaction_rollback'
}

export class AgentCoordinationManager extends EventEmitter {
  private static instance: AgentCoordinationManager;
  private coordinationEvents: Map<string, CoordinationEvent> = new Map();
  private synchronizationPoints: Map<string, SynchronizationPoint> = new Map();
  private resourceLocks: Map<string, ResourceLock> = new Map();
  private consensusRequests: Map<string, ConsensusRequest> = new Map();
  private leaderElections: Map<string, LeaderElection> = new Map();
  private agents: Map<string, BaseAgent> = new Map();
  private deadlockDetector: NodeJS.Timeout;
  private lockCleanupTimer: NodeJS.Timeout;

  private constructor() {
    super();
    this.setupMessageHandling();
    this.startDeadlockDetector();
    this.startLockCleanup();
  }

  static getInstance(): AgentCoordinationManager {
    if (!AgentCoordinationManager.instance) {
      AgentCoordinationManager.instance = new AgentCoordinationManager();
    }
    return AgentCoordinationManager.instance;
  }

  /**
   * Register an agent with the coordination manager
   */
  registerAgent(agent: BaseAgent): void {
    this.agents.set(agent.id, agent);
    
    // Subscribe to coordination messages
    agentCommunication.subscribe({
      agentId: agent.id,
      messageTypes: [
        MessageType.CONSENSUS_REQUEST,
        MessageType.CONSENSUS_RESPONSE,
        MessageType.WORKFLOW_EVENT
      ],
      callback: async (message) => {
        await this.handleCoordinationMessage(agent.id, message);
      }
    });

    this.emit('agent_registered', agent);
  }

  /**
   * Create a synchronization point
   */
  createSynchronizationPoint(
    name: string,
    requiredParticipants: string[],
    options: {
      barrier?: boolean;
      timeout?: number;
      callback?: (participants: string[]) => Promise<void>;
      metadata?: Record<string, any>;
    } = {}
  ): string {
    const id = this.generateId('sync');
    const syncPoint: SynchronizationPoint = {
      id,
      name,
      requiredParticipants,
      arrivedParticipants: new Set(),
      waitingParticipants: new Set(),
      barrier: options.barrier || false,
      timeout: options.timeout,
      callback: options.callback,
      metadata: options.metadata
    };

    this.synchronizationPoints.set(id, syncPoint);
    this.emit('sync_point_created', syncPoint);

    // Setup timeout if specified
    if (options.timeout) {
      setTimeout(() => {
        this.handleSyncPointTimeout(id);
      }, options.timeout);
    }

    return id;
  }

  /**
   * Agent arrives at synchronization point
   */
  async arriveAtSyncPoint(syncPointId: string, agentId: string): Promise<void> {
    const syncPoint = this.synchronizationPoints.get(syncPointId);
    if (!syncPoint) {
      throw new Error(`Synchronization point ${syncPointId} not found`);
    }

    if (!syncPoint.requiredParticipants.includes(agentId)) {
      throw new Error(`Agent ${agentId} not required at sync point ${syncPointId}`);
    }

    syncPoint.arrivedParticipants.add(agentId);
    syncPoint.waitingParticipants.delete(agentId);

    this.emit('agent_arrived_at_sync', { syncPoint, agentId });

    // Check if all participants have arrived
    if (syncPoint.arrivedParticipants.size === syncPoint.requiredParticipants.length) {
      await this.releaseSyncPoint(syncPointId);
    } else if (syncPoint.barrier) {
      // Agent waits at barrier
      syncPoint.waitingParticipants.add(agentId);
      
      // Notify agent to wait
      await agentCommunication.sendMessage({
        from: 'coordination_manager',
        to: agentId,
        type: MessageType.WORKFLOW_EVENT,
        content: JSON.stringify({
          action: 'wait_at_barrier',
          syncPointId,
          waitingFor: syncPoint.requiredParticipants.length - syncPoint.arrivedParticipants.size
        }),
        priority: MessagePriority.MEDIUM
      });
    }
  }

  /**
   * Release synchronization point
   */
  private async releaseSyncPoint(syncPointId: string): Promise<void> {
    const syncPoint = this.synchronizationPoints.get(syncPointId);
    if (!syncPoint) return;

    // Execute callback if provided
    if (syncPoint.callback) {
      try {
        await syncPoint.callback(Array.from(syncPoint.arrivedParticipants));
      } catch (error) {
        this.emit('sync_point_error', { syncPoint, error });
      }
    }

    // Notify all participants
    for (const agentId of syncPoint.arrivedParticipants) {
      await agentCommunication.sendMessage({
        from: 'coordination_manager',
        to: agentId,
        type: MessageType.WORKFLOW_EVENT,
        content: JSON.stringify({
          action: 'sync_point_released',
          syncPointId
        }),
        priority: MessagePriority.HIGH
      });
    }

    this.synchronizationPoints.delete(syncPointId);
    this.emit('sync_point_released', syncPoint);
  }

  /**
   * Handle sync point timeout
   */
  private async handleSyncPointTimeout(syncPointId: string): Promise<void> {
    const syncPoint = this.synchronizationPoints.get(syncPointId);
    if (!syncPoint) return;

    const missingParticipants = syncPoint.requiredParticipants.filter(
      p => !syncPoint.arrivedParticipants.has(p)
    );

    this.emit('sync_point_timeout', { syncPoint, missingParticipants });

    // Clean up
    this.synchronizationPoints.delete(syncPointId);
  }

  /**
   * Acquire a resource lock
   */
  async acquireLock(
    resourceId: string,
    agentId: string,
    lockType: LockType = LockType.EXCLUSIVE,
    options: {
      ttl?: number;
      priority?: CoordinationPriority;
      timeout?: number;
    } = {}
  ): Promise<boolean> {
    const existingLock = this.resourceLocks.get(resourceId);
    
    if (!existingLock) {
      // Create new lock
      const lock: ResourceLock = {
        id: this.generateId('lock'),
        resourceId,
        holderId: agentId,
        type: lockType,
        acquired: new Date(),
        ttl: options.ttl,
        waitQueue: [],
        metadata: { priority: options.priority || CoordinationPriority.MEDIUM }
      };

      this.resourceLocks.set(resourceId, lock);
      this.emit('lock_acquired', { lock, agentId });

      // Setup TTL if specified
      if (options.ttl) {
        setTimeout(() => {
          this.releaseLock(resourceId, agentId);
        }, options.ttl);
      }

      return true;
    }

    // Check if lock is compatible
    if (existingLock.type === LockType.SHARED && lockType === LockType.SHARED) {
      // Can share the lock
      existingLock.holderId = `${existingLock.holderId},${agentId}`;
      this.emit('lock_shared', { lock: existingLock, agentId });
      return true;
    }

    // Add to wait queue
    existingLock.waitQueue.push({
      agentId,
      requested: new Date(),
      priority: options.priority || CoordinationPriority.MEDIUM
    });

    // Sort wait queue by priority
    existingLock.waitQueue.sort((a, b) => {
      const priorityOrder = {
        [CoordinationPriority.CRITICAL]: 4,
        [CoordinationPriority.HIGH]: 3,
        [CoordinationPriority.MEDIUM]: 2,
        [CoordinationPriority.LOW]: 1
      };
      return priorityOrder[b.priority] - priorityOrder[a.priority];
    });

    this.emit('lock_queued', { resourceId, agentId });

    // Handle timeout if specified
    if (options.timeout) {
      setTimeout(() => {
        this.removeFromWaitQueue(resourceId, agentId);
      }, options.timeout);
    }

    return false;
  }

  /**
   * Release a resource lock
   */
  async releaseLock(resourceId: string, agentId: string): Promise<void> {
    const lock = this.resourceLocks.get(resourceId);
    if (!lock) return;

    if (!lock.holderId.includes(agentId)) {
      throw new Error(`Agent ${agentId} does not hold lock on resource ${resourceId}`);
    }

    // Remove agent from holders
    const holders = lock.holderId.split(',');
    const newHolders = holders.filter(h => h !== agentId);

    if (newHolders.length === 0) {
      // No more holders, process wait queue
      if (lock.waitQueue.length > 0) {
        const nextWaiter = lock.waitQueue.shift()!;
        lock.holderId = nextWaiter.agentId;
        lock.acquired = new Date();
        
        // Notify the waiting agent
        await agentCommunication.sendMessage({
          from: 'coordination_manager',
          to: nextWaiter.agentId,
          type: MessageType.WORKFLOW_EVENT,
          content: JSON.stringify({
            action: 'lock_acquired',
            resourceId,
            lockId: lock.id
          }),
          priority: MessagePriority.HIGH
        });

        this.emit('lock_transferred', { lock, newHolder: nextWaiter.agentId });
      } else {
        // No waiters, remove lock
        this.resourceLocks.delete(resourceId);
        this.emit('lock_released', { resourceId, agentId });
      }
    } else {
      // Still has other holders (shared lock)
      lock.holderId = newHolders.join(',');
      this.emit('lock_partially_released', { lock, agentId });
    }
  }

  /**
   * Remove agent from wait queue
   */
  private removeFromWaitQueue(resourceId: string, agentId: string): void {
    const lock = this.resourceLocks.get(resourceId);
    if (!lock) return;

    lock.waitQueue = lock.waitQueue.filter(w => w.agentId !== agentId);
    this.emit('lock_wait_timeout', { resourceId, agentId });
  }

  /**
   * Start consensus request
   */
  async startConsensus(
    question: string,
    options: string[],
    participants: string[],
    threshold: number = 75,
    deadline?: Date
  ): Promise<string> {
    const id = this.generateId('consensus');
    const consensus: ConsensusRequest = {
      id,
      question,
      options,
      participants,
      votes: new Map(),
      threshold,
      deadline,
      status: CoordinationStatus.PENDING
    };

    this.consensusRequests.set(id, consensus);
    consensus.status = CoordinationStatus.IN_PROGRESS;

    // Send consensus request to all participants
    for (const agentId of participants) {
      await agentCommunication.sendMessage({
        from: 'coordination_manager',
        to: agentId,
        type: MessageType.CONSENSUS_REQUEST,
        content: JSON.stringify({
          consensusId: id,
          question,
          options,
          deadline: deadline?.toISOString()
        }),
        priority: MessagePriority.HIGH
      });
    }

    this.emit('consensus_started', consensus);

    // Setup deadline timer
    if (deadline) {
      setTimeout(() => {
        this.handleConsensusDeadline(id);
      }, deadline.getTime() - Date.now());
    }

    return id;
  }

  /**
   * Submit vote for consensus
   */
  async submitVote(consensusId: string, agentId: string, vote: string): Promise<void> {
    const consensus = this.consensusRequests.get(consensusId);
    if (!consensus) {
      throw new Error(`Consensus request ${consensusId} not found`);
    }

    if (!consensus.participants.includes(agentId)) {
      throw new Error(`Agent ${agentId} not a participant in consensus ${consensusId}`);
    }

    if (!consensus.options.includes(vote)) {
      throw new Error(`Invalid vote option: ${vote}`);
    }

    consensus.votes.set(agentId, vote);
    this.emit('vote_submitted', { consensus, agentId, vote });

    // Check if consensus is reached
    await this.checkConsensus(consensusId);
  }

  /**
   * Check if consensus is reached
   */
  private async checkConsensus(consensusId: string): Promise<void> {
    const consensus = this.consensusRequests.get(consensusId);
    if (!consensus) return;

    const totalVotes = consensus.votes.size;
    const totalParticipants = consensus.participants.length;

    if (totalVotes === totalParticipants) {
      // All votes collected, check for consensus
      const voteCounts = new Map<string, number>();
      
      for (const vote of consensus.votes.values()) {
        voteCounts.set(vote, (voteCounts.get(vote) || 0) + 1);
      }

      // Find the option with the most votes
      let maxVotes = 0;
      let winningOption = '';
      
      for (const [option, count] of voteCounts.entries()) {
        if (count > maxVotes) {
          maxVotes = count;
          winningOption = option;
        }
      }

      const percentage = (maxVotes / totalParticipants) * 100;
      
      if (percentage >= consensus.threshold) {
        consensus.result = winningOption;
        consensus.status = CoordinationStatus.COMPLETED;
        await this.notifyConsensusResult(consensusId);
      } else {
        consensus.status = CoordinationStatus.FAILED;
        await this.notifyConsensusFailure(consensusId);
      }
    }
  }

  /**
   * Notify consensus result
   */
  private async notifyConsensusResult(consensusId: string): Promise<void> {
    const consensus = this.consensusRequests.get(consensusId);
    if (!consensus) return;

    for (const agentId of consensus.participants) {
      await agentCommunication.sendMessage({
        from: 'coordination_manager',
        to: agentId,
        type: MessageType.CONSENSUS_RESPONSE,
        content: JSON.stringify({
          consensusId,
          result: consensus.result,
          status: 'completed'
        }),
        priority: MessagePriority.HIGH
      });
    }

    this.emit('consensus_reached', consensus);
    this.consensusRequests.delete(consensusId);
  }

  /**
   * Notify consensus failure
   */
  private async notifyConsensusFailure(consensusId: string): Promise<void> {
    const consensus = this.consensusRequests.get(consensusId);
    if (!consensus) return;

    for (const agentId of consensus.participants) {
      await agentCommunication.sendMessage({
        from: 'coordination_manager',
        to: agentId,
        type: MessageType.CONSENSUS_RESPONSE,
        content: JSON.stringify({
          consensusId,
          status: 'failed',
          reason: 'Consensus threshold not reached'
        }),
        priority: MessagePriority.HIGH
      });
    }

    this.emit('consensus_failed', consensus);
    this.consensusRequests.delete(consensusId);
  }

  /**
   * Handle consensus deadline
   */
  private async handleConsensusDeadline(consensusId: string): Promise<void> {
    const consensus = this.consensusRequests.get(consensusId);
    if (!consensus || consensus.status !== CoordinationStatus.IN_PROGRESS) return;

    consensus.status = CoordinationStatus.TIMEOUT;
    await this.notifyConsensusTimeout(consensusId);
  }

  /**
   * Notify consensus timeout
   */
  private async notifyConsensusTimeout(consensusId: string): Promise<void> {
    const consensus = this.consensusRequests.get(consensusId);
    if (!consensus) return;

    for (const agentId of consensus.participants) {
      await agentCommunication.sendMessage({
        from: 'coordination_manager',
        to: agentId,
        type: MessageType.CONSENSUS_RESPONSE,
        content: JSON.stringify({
          consensusId,
          status: 'timeout'
        }),
        priority: MessagePriority.HIGH
      });
    }

    this.emit('consensus_timeout', consensus);
    this.consensusRequests.delete(consensusId);
  }

  /**
   * Start leader election
   */
  async startLeaderElection(candidates: string[], metadata?: Record<string, any>): Promise<string> {
    const id = this.generateId('election');
    const election: LeaderElection = {
      id,
      candidates,
      votes: new Map(),
      term: Date.now(),
      status: CoordinationStatus.IN_PROGRESS,
      metadata
    };

    this.leaderElections.set(id, election);

    // Notify candidates
    for (const candidateId of candidates) {
      await agentCommunication.sendMessage({
        from: 'coordination_manager',
        to: candidateId,
        type: MessageType.WORKFLOW_EVENT,
        content: JSON.stringify({
          action: 'leader_election_started',
          electionId: id,
          candidates
        }),
        priority: MessagePriority.HIGH
      });
    }

    this.emit('leader_election_started', election);
    return id;
  }

  /**
   * Detect deadlocks
   */
  private detectDeadlocks(): void {
    const waitGraph = new Map<string, Set<string>>();
    
    // Build wait-for graph
    for (const lock of this.resourceLocks.values()) {
      const holders = lock.holderId.split(',');
      
      for (const waiter of lock.waitQueue) {
        if (!waitGraph.has(waiter.agentId)) {
          waitGraph.set(waiter.agentId, new Set());
        }
        
        for (const holder of holders) {
          waitGraph.get(waiter.agentId)!.add(holder);
        }
      }
    }

    // Detect cycles in wait graph
    const cycles = this.findCycles(waitGraph);
    
    for (const cycle of cycles) {
      const deadlock: DeadlockDetection = {
        id: this.generateId('deadlock'),
        detectedAt: new Date(),
        involvedAgents: cycle,
        involvedResources: this.getResourcesInvolved(cycle),
        resolutionStrategy: DeadlockResolutionStrategy.TIMEOUT,
        resolved: false
      };

      this.emit('deadlock_detected', deadlock);
      this.resolveDeadlock(deadlock);
    }
  }

  /**
   * Find cycles in wait graph
   */
  private findCycles(graph: Map<string, Set<string>>): string[][] {
    const cycles: string[][] = [];
    const visited = new Set<string>();
    const recursionStack = new Set<string>();

    const dfs = (node: string, path: string[]): void => {
      if (recursionStack.has(node)) {
        const cycleStart = path.indexOf(node);
        if (cycleStart !== -1) {
          cycles.push(path.slice(cycleStart));
        }
        return;
      }

      if (visited.has(node)) return;

      visited.add(node);
      recursionStack.add(node);
      path.push(node);

      const neighbors = graph.get(node) || new Set();
      for (const neighbor of neighbors) {
        dfs(neighbor, [...path]);
      }

      recursionStack.delete(node);
    };

    for (const node of graph.keys()) {
      if (!visited.has(node)) {
        dfs(node, []);
      }
    }

    return cycles;
  }

  /**
   * Get resources involved in deadlock
   */
  private getResourcesInvolved(involvedAgents: string[]): string[] {
    const resources: string[] = [];
    
    for (const [resourceId, lock] of this.resourceLocks.entries()) {
      const holders = lock.holderId.split(',');
      const waiters = lock.waitQueue.map(w => w.agentId);
      
      if (involvedAgents.some(agent => holders.includes(agent) || waiters.includes(agent))) {
        resources.push(resourceId);
      }
    }

    return resources;
  }

  /**
   * Resolve deadlock
   */
  private async resolveDeadlock(deadlock: DeadlockDetection): Promise<void> {
    switch (deadlock.resolutionStrategy) {
      case DeadlockResolutionStrategy.TIMEOUT:
        // Release oldest lock
        const oldestLock = this.findOldestLock(deadlock.involvedResources);
        if (oldestLock) {
          await this.releaseLock(oldestLock.resourceId, oldestLock.holderId.split(',')[0]);
        }
        break;

      case DeadlockResolutionStrategy.PRIORITY_BASED:
        // Release lock held by lowest priority agent
        // Implementation depends on priority system
        break;

      // Add more resolution strategies as needed
    }

    deadlock.resolved = true;
    this.emit('deadlock_resolved', deadlock);
  }

  /**
   * Find oldest lock among involved resources
   */
  private findOldestLock(resourceIds: string[]): ResourceLock | null {
    let oldestLock: ResourceLock | null = null;
    let oldestTime = Date.now();

    for (const resourceId of resourceIds) {
      const lock = this.resourceLocks.get(resourceId);
      if (lock && lock.acquired.getTime() < oldestTime) {
        oldestTime = lock.acquired.getTime();
        oldestLock = lock;
      }
    }

    return oldestLock;
  }

  /**
   * Handle coordination messages
   */
  private async handleCoordinationMessage(agentId: string, message: AgentMessage): Promise<void> {
    try {
      const data = JSON.parse(message.content);
      
      switch (message.type) {
        case MessageType.CONSENSUS_RESPONSE:
          await this.submitVote(data.consensusId, agentId, data.vote);
          break;
        // Add more message handlers as needed
      }
    } catch (error) {
      console.error('Error handling coordination message:', error);
    }
  }

  /**
   * Setup message handling
   */
  private setupMessageHandling(): void {
    agentCommunication.subscribe({
      agentId: 'coordination_manager',
      messageTypes: [MessageType.CONSENSUS_RESPONSE, MessageType.WORKFLOW_EVENT],
      callback: async (message) => {
        await this.handleCoordinationMessage(message.from, message);
      }
    });
  }

  /**
   * Start deadlock detector
   */
  private startDeadlockDetector(): void {
    this.deadlockDetector = setInterval(() => {
      this.detectDeadlocks();
    }, 10000); // Check every 10 seconds
  }

  /**
   * Start lock cleanup
   */
  private startLockCleanup(): void {
    this.lockCleanupTimer = setInterval(() => {
      this.cleanupExpiredLocks();
    }, 60000); // Clean up every minute
  }

  /**
   * Clean up expired locks
   */
  private cleanupExpiredLocks(): void {
    const now = Date.now();
    
    for (const [resourceId, lock] of this.resourceLocks.entries()) {
      if (lock.ttl && now - lock.acquired.getTime() > lock.ttl) {
        this.releaseLock(resourceId, lock.holderId.split(',')[0]);
      }
    }
  }

  /**
   * Generate unique ID
   */
  private generateId(prefix: string): string {
    return `${prefix}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Get coordination statistics
   */
  getStatistics(): {
    activeSyncPoints: number;
    activeLocks: number;
    activeConsensus: number;
    totalCoordinationEvents: number;
    deadlocksDetected: number;
    averageConsensusTime: number;
  } {
    const events = Array.from(this.coordinationEvents.values());
    const deadlocks = events.filter(e => e.type === CoordinationEventType.DEADLOCK_DETECTION);
    
    return {
      activeSyncPoints: this.synchronizationPoints.size,
      activeLocks: this.resourceLocks.size,
      activeConsensus: this.consensusRequests.size,
      totalCoordinationEvents: events.length,
      deadlocksDetected: deadlocks.length,
      averageConsensusTime: 0 // Calculate based on completed consensus requests
    };
  }

  /**
   * Shutdown coordination manager
   */
  shutdown(): void {
    if (this.deadlockDetector) {
      clearInterval(this.deadlockDetector);
    }
    if (this.lockCleanupTimer) {
      clearInterval(this.lockCleanupTimer);
    }
    
    this.coordinationEvents.clear();
    this.synchronizationPoints.clear();
    this.resourceLocks.clear();
    this.consensusRequests.clear();
    this.leaderElections.clear();
    this.agents.clear();
    this.removeAllListeners();
  }
}

export const agentCoordination = AgentCoordinationManager.getInstance();
