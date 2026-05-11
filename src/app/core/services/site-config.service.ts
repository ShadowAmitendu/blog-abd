import { Injectable, signal } from '@angular/core';
import { AppwriteService } from './appwrite.service';
import { CacheService } from './cache.service';
import { ISiteConfig } from '../models/site-config.interface';
import { environment } from '../../../environments/environment';

/** Appwrite collection and document IDs for site configuration. */
const CONFIG_COLLECTION = 'site_config';
const CONFIG_DOCUMENT = 'global_config';

/** Cache key for the site configuration. */
const CACHE_KEY = 'site_config';

/** Cache TTL: 2 hours — config rarely changes. */
const CACHE_TTL = 2 * 60 * 60 * 1000;

/**
 * Manages the site-wide configuration stored in Appwrite.
 *
 * Provides reactive access to config values (hero section, about text,
 * author avatar, etc.) and methods to update them.
 *
 * ### Caching
 * The configuration is cached in `localStorage` so repeat visits load
 * instantly without a network round-trip. A background refresh ensures
 * the cache stays fresh for the next visit.
 */
@Injectable({
  providedIn: 'root',
})
export class SiteConfigService {
  /** Current site configuration, or null if not yet loaded. */
  readonly config = signal<ISiteConfig | null>(null);

  constructor(
    private readonly appwrite: AppwriteService,
    private readonly cache: CacheService,
  ) {
    this.loadConfig();
  }

  /**
   * Loads the site configuration, prioritising the device cache
   * for instant display and refreshing from the network in the background.
   */
  async loadConfig(): Promise<void> {
    if (this.config()) return; // Already loaded

    // ── Tier 1: localStorage cache ──
    const stored = this.cache.get<ISiteConfig>(CACHE_KEY, CACHE_TTL);
    if (stored) {
      this.config.set(stored);
      // Background refresh to keep cache warm
      this.backgroundRefreshConfig();
      return;
    }

    // ── Tier 2: Network fetch ──
    await this.fetchAndCacheConfig();
  }

  /**
   * Persists partial config updates and merges them into local state.
   * Also updates the local cache immediately for consistency.
   */
  async updateConfig(updates: Partial<ISiteConfig>): Promise<void> {
    try {
      await this.appwrite.databases.updateDocument({
        databaseId: environment.databaseId,
        collectionId: CONFIG_COLLECTION,
        documentId: CONFIG_DOCUMENT,
        data: updates,
      });

      const merged = { ...this.config()!, ...updates } as ISiteConfig;
      this.config.update((curr) => merged);
      this.cache.set(CACHE_KEY, merged);
    } catch (error) {
      console.error('Failed to update config:', error);
      throw error;
    }
  }

  // ─── Private Helpers ──────────────────────────────────────────

  /** Fetches config from the network and populates the cache. */
  private async fetchAndCacheConfig(): Promise<void> {
    try {
      const doc = await this.appwrite.databases.getDocument({
        databaseId: environment.databaseId,
        collectionId: CONFIG_COLLECTION,
        documentId: CONFIG_DOCUMENT,
      });

      const siteConfig = this.mapToSiteConfig(doc);
      this.config.set(siteConfig);
      this.cache.set(CACHE_KEY, siteConfig);
    } catch (error) {
      console.error('Failed to load site config from Appwrite:', error);
    }
  }

  /**
   * Silently refreshes config in the background.
   * Does not block the caller — failures are swallowed.
   */
  private backgroundRefreshConfig(): void {
    this.fetchAndCacheConfig().catch(() => {});
  }

  /** Maps a raw Appwrite document to an `ISiteConfig`. */
  private mapToSiteConfig(doc: Record<string, any>): ISiteConfig {
    return {
      heroTitle: doc['heroTitle'],
      heroSubtitle: doc['heroSubtitle'],
      aboutText: doc['aboutText'],
      availableForWork: doc['availableForWork'],
      authorAvatarUrl: doc['authorAvatarUrl'],
      authorTagline: doc['authorTagline'],
      contactEmail: doc['contactEmail'],
      contactNote: doc['contactNote'],
    };
  }
}
