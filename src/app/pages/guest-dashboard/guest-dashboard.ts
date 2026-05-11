import { Component, inject, signal, computed, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, Router } from '@angular/router';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { AppwriteService } from '../../core/services/appwrite.service';
import { BlogFacade } from '../../core/services/blog-facade.service';
import { ViewCounterService } from '../../core/services/view-counter';
import { IBlogPost } from '../../core/models/blog-post.interface';
import { Button } from '../../shared/components/button/button';
import { FormField } from '../../shared/components/form-field/form-field';
import { Models, AuthenticationFactor, AuthenticatorType } from 'appwrite';
import { AuthorFacade } from '../../core/services/author-facade.service';

/**
 * Limited dashboard for guest authors.
 *
 * Provides only essential features:
 * - View and manage their own posts
 * - Create new posts
 * - Basic profile (name, password) management
 * - Logout
 */
@Component({
  selector: 'app-guest-dashboard',
  imports: [CommonModule, RouterLink, ReactiveFormsModule, Button, FormField],
  templateUrl: './guest-dashboard.html',
  styleUrl: './guest-dashboard.css',
})
export class GuestDashboard implements OnInit {
  private appwrite = inject(AppwriteService);
  private blogService = inject(BlogFacade);
  private viewCounter = inject(ViewCounterService);
  private authorFacade = inject(AuthorFacade);
  private router = inject(Router);
  private fb = inject(FormBuilder);

  currentUser = signal<Models.User<Models.Preferences> | null>(null);
  isLoading = signal(true);
  isMobileMenuOpen = signal(false);
  activeTab = signal<'posts' | 'profile' | 'security'>('posts');

  allPosts = signal<IBlogPost[]>([]);
  myPosts = computed(() => {
    const user = this.currentUser();
    if (!user) return [];
    const userName = user.name?.toLowerCase() || '';
    return this.allPosts().filter(p => {
      const postAuthor = (p.authorName || '').toLowerCase();
      return postAuthor.includes(userName) || userName.includes(postAuthor.split(' ')[0]);
    });
  });
  postsLoading = signal(true);
  viewCounts = signal<Map<string, number>>(new Map());
  totalViews = computed(() => {
    let total = 0;
    for (const count of this.viewCounts().values()) total += count;
    return total;
  });

  profileForm = this.fb.group({ name: ['', Validators.required] });
  passwordForm = this.fb.group({
    newPassword: ['', [Validators.required, Validators.minLength(8)]],
    oldPassword: ['', Validators.required]
  });
  profileMsg = signal<{ type: 'success' | 'error'; text: string } | null>(null);
  passwordMsg = signal<{ type: 'success' | 'error'; text: string } | null>(null);
  securityMsg = signal<{ type: 'success' | 'error'; text: string } | null>(null);
  isSaving = signal(false);

  // Security / MFA State
  isManuallyVerified = signal(false);
  mfaSetupStep = signal<0 | 1>(0);
  mfaUri = signal('');
  mfaSecret = signal('');
  mfaOtpControl = this.fb.control('', [Validators.required, Validators.minLength(6), Validators.maxLength(6)]);

  isDeleteModalOpen = signal(false);
  postToDelete = signal<IBlogPost | null>(null);
  isDeleting = signal(false);

  async ngOnInit() {
    try {
      const user = await this.appwrite.account.get();
      this.currentUser.set(user);
      this.profileForm.patchValue({ name: user.name });

      // Check if admin has created an author profile for this user
      const authors = await this.authorFacade.getAuthors();
      const isLinked = authors.some(a => a.name.toLowerCase() === user.name.toLowerCase());
      this.isManuallyVerified.set(isLinked);

    } catch {
      this.router.navigate(['/']);
      return;
    } finally {
      this.isLoading.set(false);
    }
    await this.loadPosts();
  }

  async loadPosts() {
    this.postsLoading.set(true);
    try {
      const fetched = await this.blogService.getPosts();
      this.allPosts.set(fetched);
      // Fetch view counts in background
      const slugs = fetched.map(p => p.slug);
      this.viewCounter.getViewCounts(slugs).then(counts => this.viewCounts.set(counts));
    } catch (e) {
      console.error('Failed to load posts:', e);
    } finally {
      this.postsLoading.set(false);
    }
  }

  selectTab(tab: 'posts' | 'profile' | 'security') {
    this.activeTab.set(tab);
    this.isMobileMenuOpen.set(false);
    this.securityMsg.set(null);
    this.mfaSetupStep.set(0);
  }

  async onUpdateName() {
    if (this.profileForm.invalid) return;
    this.isSaving.set(true);
    this.profileMsg.set(null);
    try {
      await this.appwrite.account.updateName({ name: this.profileForm.value.name! });
      this.currentUser.set(await this.appwrite.account.get());
      this.profileMsg.set({ type: 'success', text: 'Name updated successfully!' });
    } catch (e: any) {
      this.profileMsg.set({ type: 'error', text: e.message || 'Failed to update name.' });
    } finally {
      this.isSaving.set(false);
    }
  }

  async onUpdatePassword() {
    if (this.passwordForm.invalid) return;
    this.isSaving.set(true);
    this.passwordMsg.set(null);
    const { newPassword, oldPassword } = this.passwordForm.value;
    try {
      await this.appwrite.account.updatePassword({ password: newPassword!, oldPassword: oldPassword! });
      this.passwordMsg.set({ type: 'success', text: 'Password updated successfully!' });
      this.passwordForm.reset();
    } catch (e: any) {
      this.passwordMsg.set({ type: 'error', text: e.message || 'Failed to update password.' });
    } finally {
      this.isSaving.set(false);
    }
  }

  // MFA Management
  async initiateTotpSetup() {
    this.isSaving.set(true);
    this.securityMsg.set(null);
    try {
      const auth = await this.appwrite.account.createMFAAuthenticator(AuthenticatorType.Totp);
      this.mfaUri.set(auth.uri);
      // Extract secret from URI for manual entry (e.g. otpauth://totp/...?secret=XXXX)
      const secretMatch = auth.uri.match(/secret=([A-Z2-7]+)/i);
      this.mfaSecret.set(secretMatch ? secretMatch[1] : 'Unknown');
      this.mfaSetupStep.set(1);
    } catch (e: any) {
      this.securityMsg.set({ type: 'error', text: e.message || 'Failed to initiate MFA setup.' });
    } finally {
      this.isSaving.set(false);
    }
  }

  async verifyAndEnableTotp() {
    if (this.mfaOtpControl.invalid) return;
    this.isSaving.set(true);
    this.securityMsg.set(null);
    try {
      await this.appwrite.account.updateMFAAuthenticator(
        AuthenticatorType.Totp,
        this.mfaOtpControl.value!
      );
      // Ensure account MFA is turned on
      await this.appwrite.account.updateMFA(true);
      this.currentUser.set(await this.appwrite.account.get());
      this.mfaSetupStep.set(0);
      this.mfaOtpControl.reset();
      this.securityMsg.set({ type: 'success', text: 'Authenticator App MFA successfully enabled!' });
    } catch (e: any) {
      this.securityMsg.set({ type: 'error', text: e.message || 'Invalid verification code.' });
    } finally {
      this.isSaving.set(false);
    }
  }

  async disableMfa() {
    if (!confirm('Are you sure you want to disable Multi-Factor Authentication? This will make your account less secure.')) return;
    this.isSaving.set(true);
    this.securityMsg.set(null);
    try {
      await this.appwrite.account.updateMFA(false);
      this.currentUser.set(await this.appwrite.account.get());
      this.securityMsg.set({ type: 'success', text: 'MFA has been disabled.' });
    } catch (e: any) {
      this.securityMsg.set({ type: 'error', text: e.message || 'Failed to disable MFA.' });
    } finally {
      this.isSaving.set(false);
    }
  }

  openDeleteModal(post: IBlogPost) { this.postToDelete.set(post); this.isDeleteModalOpen.set(true); }
  closeDeleteModal() { this.isDeleteModalOpen.set(false); this.postToDelete.set(null); }

  async confirmDelete() {
    const post = this.postToDelete();
    if (!post?.$id) return;
    this.isDeleting.set(true);
    try {
      await this.blogService.deletePost(post.$id);
      this.closeDeleteModal();
      await this.loadPosts();
    } catch (e) { console.error('Failed to delete post:', e); }
    finally { this.isDeleting.set(false); }
  }

  async logout() {
    try { await this.appwrite.account.deleteSession({ sessionId: 'current' }); }
    catch (e) { console.error('Logout failed:', e); }
    finally {
      localStorage.removeItem('guestAuthorLoggedIn');
      localStorage.removeItem('guestAuthorName');
      this.router.navigate(['/']);
    }
  }
}
