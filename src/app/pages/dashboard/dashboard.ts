import { Component, inject, signal, computed, OnInit, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { AuthService } from '../../core/services/auth.service';
import { BlogFacade } from '../../core/services/blog-facade.service';
import { SiteConfigService } from '../../core/services/site-config.service';
import { IBlogPost } from '../../core/models/blog-post.interface';
import { Button } from '../../shared/components/button/button';
import { ImageCropper } from '../../shared/components/image-cropper/image-cropper';
import { FormField } from '../../shared/components/form-field/form-field';
import { ViewCounterService } from '../../core/services/view-counter';

@Component({
  selector: 'app-dashboard',
  imports: [CommonModule, RouterLink, ReactiveFormsModule, Button, ImageCropper, FormField],
  templateUrl: './dashboard.html'
})
export class Dashboard implements OnInit {
  auth = inject(AuthService);
  private blogService = inject(BlogFacade);
  private siteConfig = inject(SiteConfigService);
  private viewCounter = inject(ViewCounterService);
  private fb = inject(FormBuilder);

  activeTab = signal<'posts' | 'site_config' | 'settings'>('posts');
  posts = signal<IBlogPost[]>([]);
  isLoading = signal(true);
  isSaving = signal(false);
  viewCounts = signal<Map<string, number>>(new Map());

  totalViews = computed(() => {
    let total = 0;
    for (const count of this.viewCounts().values()) {
      total += count;
    }
    return total;
  });

  // Pagination
  currentPage = signal(1);
  pageSize = signal(15);

  totalPages = computed(() => {
    if (this.pageSize() === -1) return 1;
    return Math.ceil(this.posts().length / this.pageSize()) || 1;
  });

  paginatedPosts = computed(() => {
    if (this.pageSize() === -1) return this.posts();
    const start = (this.currentPage() - 1) * this.pageSize();
    return this.posts().slice(start, start + this.pageSize());
  });

  setPage(page: number) {
    if (page >= 1 && page <= this.totalPages()) {
      this.currentPage.set(page);
    }
  }

  setPageSize(event: Event) {
    const target = event.target as HTMLSelectElement;
    this.pageSize.set(Number(target.value));
    this.currentPage.set(1);
  }

  // Password Update Form
  passwordForm = this.fb.group({
    oldPassword: ['', Validators.required],
    newPassword: ['', [Validators.required, Validators.minLength(8)]]
  });
  pwdUpdateMessage = signal<{ type: 'success' | 'error', text: string } | null>(null);

  // Modal states for delete only
  isDeleteModalOpen = signal(false);
  postToDelete = signal<IBlogPost | null>(null);

  // Config Form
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

  constructor() {
    // Sync config state to the form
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

  async ngOnInit() {
    await this.loadPosts();
  }

  async loadPosts() {
    this.isLoading.set(true);
    const fetched = await this.blogService.getPosts();
    this.posts.set(fetched);
    this.isLoading.set(false);

    // Fetch view counts in background (non-blocking)
    const slugs = fetched.map(p => p.slug);
    this.viewCounter.getViewCounts(slugs).then(counts => {
      this.viewCounts.set(counts);
    });
  }

  logout() {
    this.auth.logout();
  }

  async onUpdatePassword() {
    if (this.passwordForm.invalid) return;
    this.isSaving.set(true);
    this.pwdUpdateMessage.set(null);

    const { oldPassword, newPassword } = this.passwordForm.value;

    try {
      await this.auth.updatePassword(newPassword!, oldPassword!);
      this.pwdUpdateMessage.set({ type: 'success', text: 'Password successfully updated!' });
      this.passwordForm.reset();
    } catch (error: any) {
      this.pwdUpdateMessage.set({ type: 'error', text: error.message || 'Failed to update password. Check old password.' });
    } finally {
      this.isSaving.set(false);
    }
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

  // Avatar cropper
  showCropper = signal(false);
  cropperImageSrc = signal('');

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
      const imageUrl = await this.blogService.uploadImage(file);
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

  // --- Delete ---
  openDeleteModal(post: IBlogPost) {
    this.postToDelete.set(post);
    this.isDeleteModalOpen.set(true);
  }

  closeDeleteModal() {
    this.isDeleteModalOpen.set(false);
    this.postToDelete.set(null);
  }

  async confirmDelete() {
    const post = this.postToDelete();
    if (!post || !post.$id) return;

    this.isSaving.set(true);
    try {
      await this.blogService.deletePost(post.$id);
      this.closeDeleteModal();
      await this.loadPosts();
    } catch (error) {
      console.error(error);
    } finally {
      this.isSaving.set(false);
    }
  }
}
