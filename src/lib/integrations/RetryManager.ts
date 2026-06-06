// @ts-nocheck
// Retry Manager for API Integrations
// Implements exponential backoff with jitter and circuit breaker pattern

interface RetryConfig {
  maxAttempts: number;
  baseDelay: number;
  maxDelay: number;
  backoffMultiplier: number;
  jitter?: boolean;
  circuitBreaker?: CircuitBreakerConfig;
}

interface CircuitBreakerConfig {
  failureThreshold: number;
  resetTimeout: number;
  monitoringPeriod: number;
}

interface RetryAttempt {
  attemptNumber: number;
  delay: number;
  error?: Error;
  timestamp: Date;
}

interface RetryStatistics {
  totalAttempts: number;
  successfulAttempts: number;
  failedAttempts: number;
  averageDelay: number;
  circuitBreakerState: CircuitBreakerState;
}

enum CircuitBreakerState {
  CLOSED = 'CLOSED',
  OPEN = 'OPEN',
  HALF_OPEN = 'HALF_OPEN'
}

export class RetryManager {
  private config: RetryConfig;
  private circuitBreaker?: CircuitBreaker;
  private statistics: RetryStatistics;

  constructor(config: RetryConfig) {
    this.config = {
      jitter: true,
      ...config
    };
    
    if (this.config.circuitBreaker) {
      this.circuitBreaker = new CircuitBreaker(this.config.circuitBreaker);
    }
    
    this.statistics = {
      totalAttempts: 0,
      successfulAttempts: 0,
      failedAttempts: 0,
      averageDelay: 0,
      circuitBreakerState: CircuitBreakerState.CLOSED
    };
  }

  async executeWithRetry<T>(
    operation: () => Promise<T>,
    customConfig?: Partial<RetryConfig>
  ): Promise<T> {
    const config = { ...this.config, ...customConfig };
    const attempts: RetryAttempt[] = [];
    let lastError: Error;

    // Check circuit breaker
    if (this.circuitBreaker && !this.circuitBreaker.canExecute()) {
      throw new CircuitBreakerOpenError(
        'Circuit breaker is open. Operation blocked.',
        this.circuitBreaker.getTimeUntilReset()
      );
    }

    for (let attempt = 1; attempt <= config.maxAttempts; attempt++) {
      const startTime = Date.now();
      
      try {
        const result = await operation();
        
        // Record successful attempt
        const attemptInfo: RetryAttempt = {
          attemptNumber: attempt,
          delay: 0,
          timestamp: new Date()
        };
        attempts.push(attemptInfo);
        
        // Update statistics
        this.updateStatistics(attempts, true);
        
        // Reset circuit breaker on success
        if (this.circuitBreaker) {
          this.circuitBreaker.recordSuccess();
        }
        
        return result;
        
      } catch (error) {
        lastError = error instanceof Error ? error : new Error(String(error));
        
        // Check if error is retryable
        if (!this.isRetryableError(lastError)) {
          // Update statistics for non-retryable error
          this.updateStatistics(attempts, false);
          
          // Record failure in circuit breaker
          if (this.circuitBreaker) {
            this.circuitBreaker.recordFailure();
          }
          
          throw lastError;
        }
        
        // Record failed attempt
        const attemptInfo: RetryAttempt = {
          attemptNumber: attempt,
          delay: 0,
          error: lastError,
          timestamp: new Date()
        };
        attempts.push(attemptInfo);
        
        // If this is the last attempt, don't delay
        if (attempt === config.maxAttempts) {
          break;
        }
        
        // Calculate delay for next attempt
        const delay = this.calculateDelay(attempt, config);
        attemptInfo.delay = delay;
        
        // Log retry attempt
        this.logRetryAttempt(attemptInfo, lastError);
        
        // Wait before next attempt
        await this.sleep(delay);
      }
    }
    
    // All attempts failed
    this.updateStatistics(attempts, false);
    
    // Record failure in circuit breaker
    if (this.circuitBreaker) {
      this.circuitBreaker.recordFailure();
    }
    
    throw new MaxRetriesExceededError(
      `Operation failed after ${config.maxAttempts} attempts. Last error: ${lastError.message}`,
      attempts,
      lastError
    );
  }

  private calculateDelay(attempt: number, config: RetryConfig): number {
    // Exponential backoff: baseDelay * (backoffMultiplier ^ (attempt - 1))
    let delay = config.baseDelay * Math.pow(config.backoffMultiplier, attempt - 1);
    
    // Cap at maxDelay
    delay = Math.min(delay, config.maxDelay);
    
    // Add jitter to prevent thundering herd
    if (config.jitter) {
      const jitterFactor = 0.1; // 10% jitter
      const jitterAmount = delay * jitterFactor;
      delay = delay + (Math.random() * jitterAmount * 2 - jitterAmount);
    }
    
    return Math.max(0, Math.floor(delay));
  }

  private isRetryableError(error: Error): boolean {
    // Network errors
    if (error.message.includes('ECONNRESET') || 
        error.message.includes('ETIMEDOUT') ||
        error.message.includes('ENOTFOUND') ||
        error.message.includes('ECONNREFUSED')) {
      return true;
    }
    
    // HTTP status codes that are retryable
    if ('statusCode' in error || 'status' in error) {
      const statusCode = (error as any).statusCode || (error as any).status;
      const retryableStatuses = [408, 429, 500, 502, 503, 504];
      return retryableStatuses.includes(statusCode);
    }
    
    // Rate limit errors
    if (error.name === 'RateLimitExceededError') {
      return true;
    }
    
    // Authentication errors might be retryable if token refresh is possible
    if (error.message.includes('token') && error.message.includes('expired')) {
      return true;
    }
    
    return false;
  }

  private updateStatistics(attempts: RetryAttempt[], success: boolean): void {
    this.statistics.totalAttempts += attempts.length;
    
    if (success) {
      this.statistics.successfulAttempts += 1;
    } else {
      this.statistics.failedAttempts += 1;
    }
    
    // Calculate average delay
    const totalDelay = attempts.reduce((sum, attempt) => sum + attempt.delay, 0);
    this.statistics.averageDelay = (this.statistics.averageDelay + totalDelay) / 2;
    
    // Update circuit breaker state
    if (this.circuitBreaker) {
      this.statistics.circuitBreakerState = this.circuitBreaker.getState();
    }
  }

  private logRetryAttempt(attempt: RetryAttempt, error: Error): void {
    console.warn(
      `Retry attempt ${attempt.attemptNumber} failed: ${error.message}. ` +
      `Retrying in ${attempt.delay}ms...`
    );
  }

  private async sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  getStatistics(): RetryStatistics {
    return { ...this.statistics };
  }

  reset(): void {
    this.statistics = {
      totalAttempts: 0,
      successfulAttempts: 0,
      failedAttempts: 0,
      averageDelay: 0,
      circuitBreakerState: CircuitBreakerState.CLOSED
    };
    
    if (this.circuitBreaker) {
      this.circuitBreaker.reset();
    }
  }
}

// Circuit Breaker implementation
class CircuitBreaker {
  private config: CircuitBreakerConfig;
  private state: CircuitBreakerState;
  private failureCount: number;
  private lastFailureTime: Date;
  private nextRetryTime: Date;
  private successCount: number;

  constructor(config: CircuitBreakerConfig) {
    this.config = config;
    this.state = CircuitBreakerState.CLOSED;
    this.failureCount = 0;
    this.lastFailureTime = new Date();
    this.nextRetryTime = new Date();
    this.successCount = 0;
  }

  canExecute(): boolean {
    const now = new Date();
    
    switch (this.state) {
      case CircuitBreakerState.CLOSED:
        return true;
        
      case CircuitBreakerState.OPEN:
        if (now >= this.nextRetryTime) {
          this.state = CircuitBreakerState.HALF_OPEN;
          this.successCount = 0;
          return true;
        }
        return false;
        
      case CircuitBreakerState.HALF_OPEN:
        return true;
        
      default:
        return false;
    }
  }

  recordSuccess(): void {
    this.failureCount = 0;
    
    if (this.state === CircuitBreakerState.HALF_OPEN) {
      this.successCount++;
      // After some successes, close the circuit
      if (this.successCount >= 3) {
        this.state = CircuitBreakerState.CLOSED;
      }
    }
  }

  recordFailure(): void {
    this.failureCount++;
    this.lastFailureTime = new Date();
    
    if (this.state === CircuitBreakerState.HALF_OPEN) {
      this.state = CircuitBreakerState.OPEN;
      this.scheduleNextRetry();
    } else if (this.state === CircuitBreakerState.CLOSED && 
               this.failureCount >= this.config.failureThreshold) {
      this.state = CircuitBreakerState.OPEN;
      this.scheduleNextRetry();
    }
  }

  private scheduleNextRetry(): void {
    this.nextRetryTime = new Date(Date.now() + this.config.resetTimeout);
  }

  getState(): CircuitBreakerState {
    return this.state;
  }

  getTimeUntilReset(): number {
    if (this.state === CircuitBreakerState.OPEN) {
      return Math.max(0, this.nextRetryTime.getTime() - Date.now());
    }
    return 0;
  }

  reset(): void {
    this.state = CircuitBreakerState.CLOSED;
    this.failureCount = 0;
    this.successCount = 0;
    this.lastFailureTime = new Date();
    this.nextRetryTime = new Date();
  }
}

// Custom error classes
export class MaxRetriesExceededError extends Error {
  constructor(
    message: string,
    public readonly attempts: RetryAttempt[],
    public readonly lastError: Error
  ) {
    super(message);
    this.name = 'MaxRetriesExceededError';
  }
}

export class CircuitBreakerOpenError extends Error {
  constructor(
    message: string,
    public readonly timeUntilReset: number
  ) {
    super(message);
    this.name = 'CircuitBreakerOpenError';
  }
}

// Common retry configurations
export const commonRetryConfigs = {
  // Quick operations with fast retry
  quick: {
    maxAttempts: 3,
    baseDelay: 100,
    maxDelay: 1000,
    backoffMultiplier: 2,
    jitter: true
  },
  
  // Standard API calls
  standard: {
    maxAttempts: 3,
    baseDelay: 1000,
    maxDelay: 10000,
    backoffMultiplier: 2,
    jitter: true
  },
  
  // Critical operations with aggressive retry
  critical: {
    maxAttempts: 5,
    baseDelay: 500,
    maxDelay: 30000,
    backoffMultiplier: 2,
    jitter: true,
    circuitBreaker: {
      failureThreshold: 5,
      resetTimeout: 60000,
      monitoringPeriod: 120000
    }
  },
  
  // Long-running operations
  longRunning: {
    maxAttempts: 10,
    baseDelay: 5000,
    maxDelay: 120000,
    backoffMultiplier: 1.5,
    jitter: true
  },
  
  // Network-sensitive operations
  network: {
    maxAttempts: 5,
    baseDelay: 2000,
    maxDelay: 60000,
    backoffMultiplier: 2,
    jitter: true,
    circuitBreaker: {
      failureThreshold: 3,
      resetTimeout: 30000,
      monitoringPeriod: 60000
    }
  }
};
