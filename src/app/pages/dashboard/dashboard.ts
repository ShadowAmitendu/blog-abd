import { Component, inject, signal, computed, OnInit, effect } from '@angular/core';
import { Models } from 'appwrite';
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
/**
 * Admin dashboard — the central hub for managing the blog.
 *
 * Organised into four tabbed sections:
 * 1. **Manage Posts** — Paginated post list with view counts, edit/delete
 *    actions, and a responsive card layout for mobile.
 * 2. **Site Content** — Edit hero section, about text, author avatar,
 *    contact info, and the "Available for Work" badge.
 * 3. **Security Settings** — MFA toggle, TOTP authenticator setup/removal,
 *    and password change.
 * 4. **My Profile** — Update display name, email, and phone number.
 *
 * All forms use Angular Reactive Forms with pristine-state checks
 * on submit buttons and inline spinner feedback during async saves.
 *
 * Protected by {@link authGuard}. If the user has MFA enabled but
 * hasn't completed verification, a challenge prompt is shown instead
 * of the dashboard content.
 */
export class Dashboard implements OnInit {
  auth = inject(AuthService);
  private blogService = inject(BlogFacade);
  private siteConfig = inject(SiteConfigService);
  private viewCounter = inject(ViewCounterService);
  private fb = inject(FormBuilder);

  activeTab = signal<'posts' | 'site_config' | 'settings' | 'profile'>('posts');
  isMobileMenuOpen = signal(false);

  selectTab(tab: 'posts' | 'site_config' | 'settings' | 'profile') {
    this.activeTab.set(tab);
    this.isMobileMenuOpen.set(false);
    // Auto-load sessions when switching to settings tab
    if (tab === 'settings') {
      this.loadSessions();
    }
  }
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

  // Profile Update Form
  profileForm = this.fb.group({
    name: ['', Validators.required]
  });
  profileUpdateMessage = signal<{ type: 'success' | 'error', text: string } | null>(null);

  // Email Update Form
  emailForm = this.fb.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', Validators.required]
  });
  emailUpdateMessage = signal<{ type: 'success' | 'error', text: string } | null>(null);

  // Phone Update Form
  phoneForm = this.fb.group({
    phone: ['', [Validators.required, Validators.pattern(/^\+?[1-9]\d{1,14}$/)]],
    password: ['', Validators.required]
  });
  phoneUpdateMessage = signal<{ type: 'success' | 'error', text: string } | null>(null);

  // Authenticator Setup
  authQrCode = signal<string | null>(null);
  authSecret = signal<string | null>(null);
  authSetupMessage = signal<{ type: 'success' | 'error', text: string } | null>(null);
  authForm = this.fb.group({
    otp: ['', [Validators.required, Validators.minLength(6), Validators.maxLength(6)]]
  });

  // Authenticator Removal (requires challenge verification first)
  showRemoveAuthForm = signal(false);
  removeAuthForm = this.fb.group({
    otp: ['', [Validators.required, Validators.minLength(6), Validators.maxLength(6)]]
  });

  mfaMessage = signal<{ type: 'success' | 'error', text: string } | null>(null);

  mfaRequired = computed(() => {
    const user = this.auth.currentUser();
    return user ? !user.mfa : false;
  });

  // Modal states for delete only
  isDeleteModalOpen = signal(false);
  postToDelete = signal<IBlogPost | null>(null);

  // Active Sessions
  sessions = signal<Models.Session[]>([]);
  isSessionsLoading = signal(false);
  sessionMessage = signal<{ type: 'success' | 'error', text: string } | null>(null);
  sessionToDelete = signal<Models.Session | null>(null);
  isDeleteSessionModalOpen = signal(false);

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

    effect(() => {
      const user = this.auth.currentUser();
      if (user) {
        this.profileForm.patchValue({ name: user.name }, { emitEvent: false });
        this.emailForm.patchValue({ email: user.email }, { emitEvent: false });
        this.phoneForm.patchValue({ phone: user.phone }, { emitEvent: false });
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

  async onUpdateProfile() {
    if (this.profileForm.invalid) return;
    this.isSaving.set(true);
    this.profileUpdateMessage.set(null);
    try {
      await this.auth.updateName(this.profileForm.value.name!);
      this.profileUpdateMessage.set({ type: 'success', text: 'Name successfully updated!' });
    } catch (error: any) {
      this.profileUpdateMessage.set({ type: 'error', text: error.message || 'Failed to update name.' });
    } finally {
      this.isSaving.set(false);
    }
  }

  async onUpdateEmail() {
    if (this.emailForm.invalid) return;
    this.isSaving.set(true);
    this.emailUpdateMessage.set(null);
    try {
      await this.auth.updateEmail(this.emailForm.value.email!, this.emailForm.value.password!);
      this.emailUpdateMessage.set({ type: 'success', text: 'Email successfully updated!' });
      this.emailForm.get('password')?.reset();
    } catch (error: any) {
      this.emailUpdateMessage.set({ type: 'error', text: error.message || 'Failed to update email.' });
    } finally {
      this.isSaving.set(false);
    }
  }

  async onUpdatePhone() {
    if (this.phoneForm.invalid) return;
    this.isSaving.set(true);
    this.phoneUpdateMessage.set(null);
    try {
      await this.auth.updatePhone(this.phoneForm.value.phone!, this.phoneForm.value.password!);
      this.phoneUpdateMessage.set({ type: 'success', text: 'Phone successfully updated!' });
      this.phoneForm.get('password')?.reset();
    } catch (error: any) {
      this.phoneUpdateMessage.set({ type: 'error', text: error.message || 'Failed to update phone.' });
    } finally {
      this.isSaving.set(false);
    }
  }

  async setupAuthenticator() {
    this.isSaving.set(true);
    this.authSetupMessage.set(null);
    try {
      const response = await this.auth.addAuthenticator();
      this.authSecret.set(response.secret);
      const qrDataUrl = await this.auth.getAuthenticatorQr(response.uri);
      this.authQrCode.set(qrDataUrl);
    } catch (error: any) {
      this.authSetupMessage.set({ type: 'error', text: error.message || 'Failed to initiate authenticator setup.' });
    } finally {
      this.isSaving.set(false);
    }
  }

  async verifyAuthenticator() {
    if (this.authForm.invalid) return;
    this.isSaving.set(true);
    this.authSetupMessage.set(null);
    try {
      await this.auth.verifyAuthenticator(this.authForm.value.otp!);
      this.authSetupMessage.set({ type: 'success', text: 'Authenticator verified successfully!' });
      this.authQrCode.set(null);
      this.authSecret.set(null);
      this.authForm.reset();
    } catch (error: any) {
      this.authSetupMessage.set({ type: 'error', text: error.message || 'Invalid code.' });
    } finally {
      this.isSaving.set(false);
    }
  }

  cancelAuthenticatorSetup() {
    this.authQrCode.set(null);
    this.authSecret.set(null);
    this.authSetupMessage.set(null);
    this.authForm.reset();
  }

  /** Shows the OTP verification form required before removing an authenticator. */
  startRemoveAuthenticator() {
    this.showRemoveAuthForm.set(true);
    this.authSetupMessage.set(null);
    this.removeAuthForm.reset();
  }

  /** Hides the remove-authenticator verification form. */
  cancelRemoveAuthenticator() {
    this.showRemoveAuthForm.set(false);
    this.authSetupMessage.set(null);
    this.removeAuthForm.reset();
  }

  /**
   * Verifies the TOTP code via an MFA challenge, then removes the authenticator.
   * Appwrite requires a recently verified challenge before deletion.
   */
  async confirmRemoveAuthenticator() {
    if (this.removeAuthForm.invalid) return;
    this.isSaving.set(true);
    this.authSetupMessage.set(null);
    try {
      // Step 1: Create and verify an MFA challenge to satisfy Appwrite's security requirement
      const { challengeId } = await this.auth.sendMfaChallenge();
      await this.auth.verifyMfa(challengeId, this.removeAuthForm.value.otp!);

      // Step 2: Now we can safely delete the authenticator
      await this.auth.removeAuthenticator();

      this.authSetupMessage.set({ type: 'success', text: 'Authenticator app successfully removed.' });
      this.authQrCode.set(null);
      this.authSecret.set(null);
      this.showRemoveAuthForm.set(false);
      this.removeAuthForm.reset();
    } catch (error: any) {
      this.authSetupMessage.set({ type: 'error', text: error.message || 'Invalid code or failed to remove authenticator.' });
    } finally {
      this.isSaving.set(false);
    }
  }

  async toggleMfa() {
    const user = this.auth.currentUser();
    if (!user) return;
    this.isSaving.set(true);
    this.mfaMessage.set(null);
    const newStatus = !user.mfa;
    try {
      await this.auth.updateMfa(newStatus);
      this.mfaMessage.set({ type: 'success', text: `MFA ${newStatus ? 'enabled' : 'disabled'} successfully.` });
    } catch (error: any) {
      this.mfaMessage.set({ type: 'error', text: error.message || 'Failed to update MFA settings.' });
    } finally {
      this.isSaving.set(false);
    }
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

  // --- Delete Post ---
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

  // --- Active Sessions ---
  async loadSessions() {
    this.isSessionsLoading.set(true);
    this.sessionMessage.set(null);
    try {
      const sessions = await this.auth.listSessions();
      this.sessions.set(sessions);
    } catch (error: any) {
      this.sessionMessage.set({ type: 'error', text: 'Failed to load sessions.' });
    } finally {
      this.isSessionsLoading.set(false);
    }
  }

  openDeleteSessionModal(session: Models.Session) {
    this.sessionToDelete.set(session);
    this.isDeleteSessionModalOpen.set(true);
  }

  closeDeleteSessionModal() {
    this.isDeleteSessionModalOpen.set(false);
    this.sessionToDelete.set(null);
  }

  async confirmDeleteSession() {
    const session = this.sessionToDelete();
    if (!session) return;

    this.isSaving.set(true);
    this.sessionMessage.set(null);
    try {
      await this.auth.deleteSession(session.$id);
      // If the user deleted their current session, trigger a full logout
      if (session.current) {
        this.closeDeleteSessionModal();
        await this.logout();
        return;
      }
      this.sessionMessage.set({ type: 'success', text: 'Session revoked successfully.' });
      this.closeDeleteSessionModal();
      await this.loadSessions();
    } catch (error: any) {
      this.sessionMessage.set({ type: 'error', text: error.message || 'Failed to revoke session.' });
    } finally {
      this.isSaving.set(false);
    }
  }

  /** Formats an ISO date string into a human-readable relative/absolute format. */
  formatSessionDate(isoDate: string): string {
    const date = new Date(isoDate);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  }
}
