import { Injectable, inject, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';

/**
 * Wrapper around a cached value with metadata for staleness checks.
 */
interface CacheEntry<T> {
  /** The cached payload. */
  data: T;
  /** Unix epoch (ms) when this entry was written. */
  timestamp: number;
  /** Version tag — allows invalidating old cache shapes after schema changes. */
  version: number;
}

/** Current schema version — bump this to auto-invalidate stale caches. */
const CACHE_VERSION = 1;

/**
 * Generic, `localStorage`-backed caching service with TTL (time-to-live) support.
 *
 * ### Design Goals
 * - **Reduce network calls**: Serve previously fetched data instantly from
 *   the device on repeat visits, then background-refresh when stale.
 * - **Survive page reloads**: Unlike in-memory caches, this persists across
 *   browser sessions until the TTL expires or the cache is explicitly cleared.
 * - **Zero dependencies**: Works with any serialisable data type.
 *
 * ### Cache Key Namespace
 * All keys are prefixed with `blog_cache_` to avoid collisions with other
 * `localStorage` consumers (e.g. auth tokens, third-party scripts).
 */
@Injectable({ providedIn: 'root' })
export class CacheService {
  /** Namespace prefix for all cache keys. */
  private readonly PREFIX = 'blog_cache_';
  private platformId = inject(PLATFORM_ID);

  /**
   * Stores a value in `localStorage` under the given key.
   *
   * @param key  Logical cache key (auto-prefixed internally).
   * @param data The value to cache — must be JSON-serialisable.
   */
  set<T>(key: string, data: T): void {
    try {
      const entry: CacheEntry<T> = {
        data,
        timestamp: Date.now(),
        version: CACHE_VERSION,
      };
      if (isPlatformBrowser(this.platformId)) {
        localStorage.setItem(this.PREFIX + key, JSON.stringify(entry));
      }
    } catch (e) {
      // localStorage full or unavailable — fail silently
      console.warn('Cache write failed for key:', key, e);
    }
  }

  /**
   * Retrieves a cached value if it exists and hasn't exceeded its TTL.
   *
   * @param key    Logical cache key.
   * @param ttlMs  Maximum age of the cache entry in milliseconds.
   *               Defaults to 30 minutes.
   * @returns      The cached data, or `null` if missing / expired / corrupt.
   */
  get<T>(key: string, ttlMs: number = 30 * 60 * 1000): T | null {
    if (!isPlatformBrowser(this.platformId)) return null;

    try {
      const raw = localStorage.getItem(this.PREFIX + key);
      if (!raw) return null;

      const entry: CacheEntry<T> = JSON.parse(raw);

      // Discard entries written by an older schema version
      if (entry.version !== CACHE_VERSION) {
        this.remove(key);
        return null;
      }

      // Discard if stale
      if (Date.now() - entry.timestamp > ttlMs) {
        this.remove(key);
        return null;
      }

      return entry.data;
    } catch {
      // Corrupt entry — clean up
      this.remove(key);
      return null;
    }
  }

  /**
   * Checks whether a cache entry exists and is still fresh.
   */
  has(key: string, ttlMs: number = 30 * 60 * 1000): boolean {
    return this.get(key, ttlMs) !== null;
  }

  /**
   * Removes a single cache entry.
   */
  remove(key: string): void {
    if (isPlatformBrowser(this.platformId)) {
      localStorage.removeItem(this.PREFIX + key);
    }
  }

  /**
   * Clears **all** cache entries managed by this service.
   * Does not touch other `localStorage` items (auth, etc.).
   */
  clearAll(): void {
    if (!isPlatformBrowser(this.platformId)) return;
    
    const keysToRemove: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k?.startsWith(this.PREFIX)) {
        keysToRemove.push(k);
      }
    }
    keysToRemove.forEach((k) => localStorage.removeItem(k));
  }
}
