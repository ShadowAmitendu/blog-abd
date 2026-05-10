import { Component, inject, signal, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { SiteConfigService } from '../../../../core/services/site-config.service';
import { BlogFacade } from '../../../../core/services/blog-facade.service';
import { Button } from '../../../../shared/components/button/button';
import { FormField } from '../../../../shared/components/form-field/form-field';
import { ImageCropper } from '../../../../shared/components/image-cropper/image-cropper';

@Component({
  selector: 'app-site-content',
  imports: [CommonModule, ReactiveFormsModule, Button, FormField, ImageCropper],
  templateUrl: './site-content.html'
})
export class SiteContent {
  private siteConfig = inject(SiteConfigService);
  private blogService = inject(BlogFacade);
  private fb = inject(FormBuilder);

  config = this.siteConfig.config;
  
  configForm = this.fb.group({
    heroTitle: ['', Validators.required],
    heroSubtitle: ['', Validators.required],
    aboutText: ['', Validators.required],
    availableForWork: [false],
    contactEmail: [''],
    contactNote: ['']
  });
  
  isConfigSaving = signal(false);
  configUpdateMessage = signal<{ type: 'success' | 'error', text: string } | null>(null);

  constructor() {
    effect(() => {
      const conf = this.siteConfig.config();
      if (conf) {
        this.configForm.patchValue({
          heroTitle: conf.heroTitle,
          heroSubtitle: conf.heroSubtitle,
          aboutText: conf.aboutText,
          availableForWork: conf.availableForWork,
          contactEmail: conf.contactEmail || '',
          contactNote: conf.contactNote || ''
        }, { emitEvent: false });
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
