import { Injectable, signal } from '@angular/core';
import { AppwriteService } from './appwrite.service';
import { ISiteConfig } from '../models/site-config.interface';
import { environment } from '../../../environments/environment';

/** Appwrite collection and document IDs for site configuration. */
const CONFIG_COLLECTION = 'site_config';
const CONFIG_DOCUMENT = 'global_config';

/**
 * Manages the site-wide configuration stored in Appwrite.
 *
 * Provides reactive access to config values (hero section, about text,
 * author avatar, etc.) and methods to update them.
 */
@Injectable({
  providedIn: 'root'
})
export class SiteConfigService {
  /** Current site configuration, or null if not yet loaded. */
  readonly config = signal<ISiteConfig | null>(null);

  constructor(private readonly appwrite: AppwriteService) {
    this.loadConfig();
  }

  /**
   * Loads the site configuration from Appwrite (idempotent).
   */
  async loadConfig(): Promise<void> {
    if (this.config()) return; // Already loaded

    try {
      const doc = await this.appwrite.databases.getDocument(
        environment.databaseId,
        CONFIG_COLLECTION,
        CONFIG_DOCUMENT
      );

      this.config.set(this.mapToSiteConfig(doc));
    } catch (error) {
      console.error('Failed to load site config from Appwrite:', error);
    }
  }

  /**
   * Persists partial config updates and merges them into local state.
   */
  async updateConfig(updates: Partial<ISiteConfig>): Promise<void> {
    try {
      await this.appwrite.databases.updateDocument(
        environment.databaseId,
        CONFIG_COLLECTION,
        CONFIG_DOCUMENT,
        updates
      );

      this.config.update((curr) => ({ ...curr!, ...updates } as ISiteConfig));
    } catch (error) {
      console.error('Failed to update config:', error);
      throw error;
    }
  }

  // ─── Private Helpers ──────────────────────────────────────────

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
