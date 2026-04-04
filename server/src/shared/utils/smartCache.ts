import { logger } from './logger.js';

/**
 * SmartCache — An in-memory caching system that behaves like Redis.
 * 
 * Features:
 * - O(1) Map-based lookups
 * - TTL (time-to-live) per key with auto-expiration
 * - LRU eviction when memory limit is reached
 * - Atomic increment/decrement for rate limiting
 * - Pattern matching for key deletion
 * - Namespace support for organization
 * - Statistics tracking
 * - Periodic cleanup of expired keys
 */

interface CacheEntry<T = unknown> {
  value: T;
  expiresAt: number | null; // null = never expires
  createdAt: number;
  lastAccessedAt: number;
  accessCount: number;
}

interface CacheStats {
  hits: number;
  misses: number;
  sets: number;
  deletes: number;
  evictions: number;
  size: number;
  maxSize: number;
}

export class SmartCache {
  private store: Map<string, CacheEntry>;
  private maxSize: number;
  private cleanupInterval: ReturnType<typeof setInterval> | null = null;
  private stats: CacheStats;

  constructor(maxSize: number = 10000) {
    this.store = new Map();
    this.maxSize = maxSize;
    this.stats = {
      hits: 0,
      misses: 0,
      sets: 0,
      deletes: 0,
      evictions: 0,
      size: 0,
      maxSize,
    };

    // Cleanup expired keys every 60 seconds
    this.cleanupInterval = setInterval(() => this.cleanup(), 60000);
    logger.info(`SmartCache initialized (maxSize: ${maxSize})`);
  }

  /**
   * Get a value by key
   */
  get<T = unknown>(key: string): T | null {
    const entry = this.store.get(key);

    if (!entry) {
      this.stats.misses++;
      return null;
    }

    // Check expiration
    if (entry.expiresAt && Date.now() > entry.expiresAt) {
      this.store.delete(key);
      this.stats.size--;
      this.stats.misses++;
      return null;
    }

    // Update access metadata (LRU tracking)
    entry.lastAccessedAt = Date.now();
    entry.accessCount++;
    this.stats.hits++;

    return entry.value as T;
  }

  /**
   * Set a value with optional TTL (in seconds)
   */
  set<T = unknown>(key: string, value: T, ttlSeconds?: number): void {
    // Evict if at capacity
    if (!this.store.has(key) && this.store.size >= this.maxSize) {
      this.evictLRU();
    }

    const entry: CacheEntry<T> = {
      value,
      expiresAt: ttlSeconds ? Date.now() + ttlSeconds * 1000 : null,
      createdAt: Date.now(),
      lastAccessedAt: Date.now(),
      accessCount: 0,
    };

    if (!this.store.has(key)) {
      this.stats.size++;
    }

    this.store.set(key, entry as CacheEntry);
    this.stats.sets++;
  }

  /**
   * Delete a key
   */
  del(key: string): boolean {
    const existed = this.store.delete(key);
    if (existed) {
      this.stats.size--;
      this.stats.deletes++;
    }
    return existed;
  }

  /**
   * Check if key exists (and is not expired)
   */
  has(key: string): boolean {
    const entry = this.store.get(key);
    if (!entry) return false;
    if (entry.expiresAt && Date.now() > entry.expiresAt) {
      this.store.delete(key);
      this.stats.size--;
      return false;
    }
    return true;
  }

  /**
   * Atomic increment (for rate limiting counters)
   */
  incr(key: string, ttlSeconds?: number): number {
    const current = this.get<number>(key);
    const newVal = (current || 0) + 1;
    
    if (current === null && ttlSeconds) {
      this.set(key, newVal, ttlSeconds);
    } else {
      // Preserve existing TTL
      const entry = this.store.get(key);
      if (entry) {
        entry.value = newVal;
        entry.lastAccessedAt = Date.now();
      } else {
        this.set(key, newVal, ttlSeconds);
      }
    }

    return newVal;
  }

  /**
   * Atomic decrement
   */
  decr(key: string): number {
    const current = this.get<number>(key);
    const newVal = (current || 0) - 1;
    const entry = this.store.get(key);
    if (entry) {
      entry.value = newVal;
      entry.lastAccessedAt = Date.now();
    }
    return newVal;
  }

  /**
   * Set TTL on existing key (in seconds)
   */
  expire(key: string, ttlSeconds: number): boolean {
    const entry = this.store.get(key);
    if (!entry) return false;
    entry.expiresAt = Date.now() + ttlSeconds * 1000;
    return true;
  }

  /**
   * Get remaining TTL in seconds (-1 = no expiry, -2 = key doesn't exist)
   */
  ttl(key: string): number {
    const entry = this.store.get(key);
    if (!entry) return -2;
    if (!entry.expiresAt) return -1;
    const remaining = Math.ceil((entry.expiresAt - Date.now()) / 1000);
    return remaining > 0 ? remaining : -2;
  }

  /**
   * Delete all keys matching a pattern (glob-style: * = wildcard)
   */
  delPattern(pattern: string): number {
    const regex = new RegExp('^' + pattern.replace(/\*/g, '.*') + '$');
    let count = 0;

    for (const key of this.store.keys()) {
      if (regex.test(key)) {
        this.store.delete(key);
        count++;
        this.stats.size--;
        this.stats.deletes++;
      }
    }

    return count;
  }

  /**
   * Get all keys matching a pattern
   */
  keys(pattern?: string): string[] {
    if (!pattern) return [...this.store.keys()];
    const regex = new RegExp('^' + pattern.replace(/\*/g, '.*') + '$');
    return [...this.store.keys()].filter((key) => regex.test(key));
  }

  /**
   * Get cache statistics
   */
  getStats(): CacheStats {
    return { ...this.stats, size: this.store.size };
  }

  /**
   * Clear entire cache
   */
  flush(): void {
    this.store.clear();
    this.stats.size = 0;
    logger.info('SmartCache flushed');
  }

  /**
   * Graceful shutdown
   */
  destroy(): void {
    if (this.cleanupInterval) {
      clearInterval(this.cleanupInterval);
      this.cleanupInterval = null;
    }
    this.store.clear();
    logger.info('SmartCache destroyed');
  }

  /**
   * Remove expired keys
   */
  private cleanup(): void {
    const now = Date.now();
    let cleaned = 0;

    for (const [key, entry] of this.store.entries()) {
      if (entry.expiresAt && now > entry.expiresAt) {
        this.store.delete(key);
        cleaned++;
      }
    }

    if (cleaned > 0) {
      this.stats.size = this.store.size;
      logger.debug(`SmartCache cleanup: removed ${cleaned} expired keys`);
    }
  }

  /**
   * Evict least recently used entry
   */
  private evictLRU(): void {
    let oldestKey: string | null = null;
    let oldestTime = Infinity;

    for (const [key, entry] of this.store.entries()) {
      if (entry.lastAccessedAt < oldestTime) {
        oldestTime = entry.lastAccessedAt;
        oldestKey = key;
      }
    }

    if (oldestKey) {
      this.store.delete(oldestKey);
      this.stats.evictions++;
      this.stats.size--;
    }
  }
}

// ─── Singleton Instance ────────────────────────────────────────
export const cache = new SmartCache(10000);

// ─── Namespaced cache helpers ──────────────────────────────────
export const sessionCache = {
  set: (userId: string, token: string, ttl: number) =>
    cache.set(`session:${userId}:${token}`, true, ttl),
  get: (userId: string, token: string) =>
    cache.get<boolean>(`session:${userId}:${token}`),
  del: (userId: string, token: string) =>
    cache.del(`session:${userId}:${token}`),
  delAll: (userId: string) =>
    cache.delPattern(`session:${userId}:*`),
};

export const rateLimitCache = {
  incr: (key: string, windowSeconds: number) =>
    cache.incr(`ratelimit:${key}`, windowSeconds),
  get: (key: string) =>
    cache.get<number>(`ratelimit:${key}`) || 0,
  ttl: (key: string) =>
    cache.ttl(`ratelimit:${key}`),
};

export const blacklistCache = {
  add: (token: string, ttl: number) =>
    cache.set(`blacklist:${token}`, true, ttl),
  has: (token: string) =>
    cache.has(`blacklist:${token}`),
};
