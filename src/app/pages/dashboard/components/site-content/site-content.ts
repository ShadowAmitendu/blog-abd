import { Component, effect, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { SiteConfigService } from '../../../../core/services/site-config.service';
import { BlogFacade } from '../../../../core/services/blog-facade.service';
import { Button } from '../../../../shared/components/button/button';
import { FormField } from '../../../../shared/components/form-field/form-field';

@Component({
  selector: 'app-site-content',
  imports: [CommonModule, ReactiveFormsModule, Button, FormField],
  templateUrl: './site-content.html',
})
export class SiteContent {
  isConfigSaving = signal(false);
  configUpdateMessage = signal<{ type: 'success' | 'error'; text: string } | null>(null);
  private siteConfig = inject(SiteConfigService);
  config = this.siteConfig.config;
  private blogService = inject(BlogFacade);
  private fb = inject(FormBuilder);
  configForm = this.fb.group({
    heroTitle: ['', Validators.required],
    heroSubtitle: ['', Validators.required],
    aboutText: ['', Validators.required],
    availableForWork: [false],
    contactEmail: [''],
    contactNote: [''],
  });

  constructor() {
    effect(() => {
      const conf = this.siteConfig.config();
      if (conf) {
        this.configForm.patchValue(
          {
            heroTitle: conf.heroTitle,
            heroSubtitle: conf.heroSubtitle,
            aboutText: conf.aboutText,
            availableForWork: conf.availableForWork,
            contactEmail: conf.contactEmail || '',
            contactNote: conf.contactNote || '',
          },
          { emitEvent: false },
        );
      }
    });
  }

  async onUpdateConfig() {
    if (this.configForm.invalid) return;
    this.isConfigSaving.set(true);
    this.configUpdateMessage.set(null);

    try {
      await this.siteConfig.updateConfig(this.configForm.value as any);
      this.configUpdateMessage.set({ type: 'success', text: 'Site configuration updated!' });
    } catch (error: any) {
      this.configUpdateMessage.set({ type: 'error', text: 'Failed to update config.' });
    } finally {
      this.isConfigSaving.set(false);
    }
  }
}
