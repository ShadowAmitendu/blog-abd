import { Injectable, signal } from '@angular/core';
import { AppwriteService } from './appwrite.service';
import { environment } from '../../../environments/environment';

export interface SiteConfig {
  heroTitle: string;
  heroSubtitle: string;
  aboutText: string;
  availableForWork: boolean;
  authorAvatarUrl?: string;
  authorTagline?: string;
}

@Injectable({
  providedIn: 'root'
})
export class SiteConfigService {
  config = signal<SiteConfig | null>(null);

  constructor(private appwrite: AppwriteService) {
    this.loadConfig();
  }

  async loadConfig() {
    if (this.config()) return; // Already loaded

    try {
      const response = await this.appwrite.databases.getDocument(
        environment.databaseId,
        'site_config',
        'global_config'
      );
      
      this.config.set({
        heroTitle: response['heroTitle'],
        heroSubtitle: response['heroSubtitle'],
        aboutText: response['aboutText'],
        availableForWork: response['availableForWork'],
        authorAvatarUrl: response['authorAvatarUrl'],
        authorTagline: response['authorTagline']
      });
    } catch (error) {
      console.error('Failed to load site config from Appwrite:', error);
    }
  }

  async updateConfig(newConfig: Partial<SiteConfig>) {
    try {
      await this.appwrite.databases.updateDocument(
        environment.databaseId,
        'site_config',
        'global_config',
        newConfig
      );
      
      this.config.update(curr => ({ ...curr!, ...newConfig } as SiteConfig));
    } catch (error) {
      console.error('Failed to update config', error);
      throw error;
    }
  }
}
