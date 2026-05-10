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
    authorTagline: [''],
    contactEmail: [''],
    contactNote: ['']
  });
  
  isConfigSaving = signal(false);
  configUpdateMessage = signal<{ type: 'success' | 'error', text: string } | null>(null);

  // Avatar cropper
  showCropper = signal(false);
  cropperImageSrc = signal('');

  constructor() {
    effect(() => {
      const conf = this.siteConfig.config();
      if (conf) {
        this.configForm.patchValue({
          heroTitle: conf.heroTitle,
          heroSubtitle: conf.heroSubtitle,
          aboutText: conf.aboutText,
          availableForWork: conf.availableForWork,
          authorTagline: conf.authorTagline || '',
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

  async onAvatarSelected(event: any) {
    const file = event.target.files[0];
    if (file && file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = (e) => {
        this.cropperImageSrc.set(e.target?.result as string);
        this.showCropper.set(true);
      };
      reader.readAsDataURL(file);
    }
  }

  async onAvatarCropped(file: File) {
    this.showCropper.set(false);
    this.isConfigSaving.set(true);
    this.configUpdateMessage.set(null);
    try {
      const imageUrl = await this.blogService.uploadImage(file, { maxSizeKB: 30, maxWidth: 400, maxHeight: 400 });
      await this.siteConfig.updateConfig({ authorAvatarUrl: imageUrl });
      this.configUpdateMessage.set({ type: 'success', text: 'Avatar successfully updated!' });
    } catch (error: any) {
      console.error(error);
      this.configUpdateMessage.set({ type: 'error', text: 'Failed to upload avatar.' });
    } finally {
      this.isConfigSaving.set(false);
    }
  }

  onCropperCancelled() {
    this.showCropper.set(false);
  }
}
