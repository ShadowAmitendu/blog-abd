import { Injectable } from '@angular/core';
import { CacheService } from './cache.service';

/**
 * Namespace used in the Abacus counter API.
 * Keeps all counters scoped to this project.
 */
const NAMESPACE = 'amitendus-log';

/** Base URL for the Abacus counting API. */
const API_BASE = 'https://abacus.jasoncameron.dev';

/**
 * Cache TTL for view counts — 15 minutes.
 * Counts are ephemeral and don't need long-term caching.
 */
const VIEW_COUNT_TTL = 15 * 60 * 1000;

/**
 * View counter service backed by the free Abacus counting API.
 *
 * - No database, no signup, no API key required.
 * - Each post gets a counter keyed by its slug.
 * - `/hit` increments + returns count (for readers).
 * - `/get` returns count without incrementing (for dashboard).
 *
 * ### Caching
 * - **Hit cache** (in-memory): prevents duplicate increments within a session.
 * - **View count cache** (localStorage, 15 min TTL): reduces redundant
 *   `/get` calls from the dashboard across page reloads.
 *
 * @see https://abacus.jasoncameron.dev
 */
@Injectable({ providedIn: 'root' })
export class ViewCounterService {
  /** In-memory cache to avoid duplicate hits in a single session. */
  private hitCache = new Map<string, number>();

  constructor(private readonly cache: CacheService) {}

  /**
   * Records a page view for the given slug and returns the total count.
   * Uses session cache to prevent duplicate hits on navigation back/forth.
   */
  async recordView(slug: string): Promise<number> {
    // If already hit in this session, return cached value
    if (this.hitCache.has(slug)) {
      return this.hitCache.get(slug)!;
    }

    try {
      const key = this.sanitizeKey(slug);
      const response = await fetch(`${API_BASE}/hit/${NAMESPACE}/${key}`);
      const data = await response.json();
      const count = data.value ?? 0;
      this.hitCache.set(slug, count);

      // Also update localStorage cache so dashboard picks it up
      this.cache.set(`view_count_${slug}`, count);

      return count;
    } catch (error) {
      console.error('View counter hit failed:', error);
      return 0;
    }
  }

  /**
   * Gets the current view count without incrementing.
   * Serves from localStorage cache if fresh; otherwise fetches from API.
   */
  async getViewCount(slug: string): Promise<number> {
    // Try localStorage cache first
    const cached = this.cache.get<number>(`view_count_${slug}`, VIEW_COUNT_TTL);
    if (cached !== null) {
      return cached;
    }

    try {
      const key = this.sanitizeKey(slug);
      const response = await fetch(`${API_BASE}/get/${NAMESPACE}/${key}`);

      if (!response.ok) {
        // 404 means key doesn't exist yet — no views
        return 0;
      }

      const data = await response.json();
      const count = data.value ?? 0;

      // Persist to localStorage for next access
      this.cache.set(`view_count_${slug}`, count);

      return count;
    } catch (error) {
      console.error('View counter get failed:', error);
      return 0;
    }
  }

  /**
   * Fetches view counts for multiple slugs in parallel.
   * Used by the dashboard to display all post view counts.
   */
  async getViewCounts(slugs: string[]): Promise<Map<string, number>> {
    const counts = new Map<string, number>();

    const results = await Promise.allSettled(
      slugs.map(async (slug) => {
        const count = await this.getViewCount(slug);
        return { slug, count };
      }),
    );

    for (const result of results) {
      if (result.status === 'fulfilled') {
        counts.set(result.value.slug, result.value.count);
      }
    }

    return counts;
  }

  /**
   * Ensures the key conforms to the Abacus format:
   * 3–64 chars, matching ^[A-Za-z0-9_-.]{3,64}$
   */
  private sanitizeKey(slug: string): string {
    let key = slug.replace(/[^A-Za-z0-9_\-.]/g, '-');

    // Pad if too short (minimum 3 chars)
    while (key.length < 3) {
      key = key + '_';
    }

    // Truncate if too long (max 64 chars)
    if (key.length > 64) {
      key = key.substring(0, 64);
    }

    return key;
  }
}
