import { Component, computed, inject, OnInit, signal, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { AppwriteService } from '../../core/services/appwrite.service';
import { AuthService } from '../../core/services/auth.service';
import { BlogFacade } from '../../core/services/blog-facade.service';
import { ViewCounterService } from '../../core/services/view-counter';
import { IBlogPost } from '../../core/models/blog-post.interface';
import { Models } from 'appwrite';
import { AuthorFacade } from '../../core/services/author-facade.service';
import { SecuritySettings } from '../../shared/components/security-settings/security-settings';
import { ManagePosts } from '../dashboard/components/manage-posts/manage-posts';
import { ProfileSettings } from '../dashboard/components/profile-settings/profile-settings';

import { MediaLibrary } from '../../shared/components/media-library/media-library';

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
  imports: [CommonModule, ReactiveFormsModule, SecuritySettings, ManagePosts, ProfileSettings, MediaLibrary],
  templateUrl: './guest-dashboard.html',
  styleUrls: ['./guest-dashboard.css'],
})
export class GuestDashboard implements OnInit {
  currentUser = signal<Models.User<Models.Preferences> | null>(null);
  isLoading = signal(true);
  isMobileMenuOpen = signal(false);
  activeTab = signal<'posts' | 'media' | 'profile' | 'security'>('posts');
  allPosts = signal<IBlogPost[]>([]);
  myPosts = computed(() => {
    const user = this.currentUser();
    if (!user) return [];
    const userName = user.name?.toLowerCase() || '';
    return this.allPosts().filter((p) => {
      const postAuthor = (p.authorName || '').toLowerCase();
      return postAuthor.includes(userName) || userName.includes(postAuthor.split(' ')[0]);
    });
  });
  postsLoading = signal(true);
  viewCounts = signal<Map<string, number>>(new Map());
  totalViews = computed(() => {
    let total = 0;
    const mine = this.myPosts();
    const counts = this.viewCounts();
    for (const post of mine) {
      total += counts.get(post.slug) || 0;
    }
    return total;
  });
  profileMsg = signal<{ type: 'success' | 'error'; text: string } | null>(null);
  isSaving = signal(false);
  // Security State
  isManuallyVerified = signal(false);
  canPost = signal(false);
  isDeleteModalOpen = signal(false);
  postToDelete = signal<IBlogPost | null>(null);
  isDeleting = signal(false);
  public auth = inject(AuthService);
  isNavigating = signal(false);
  isEmailVerified = computed(() => this.currentUser()?.emailVerification || false);
  private appwrite = inject(AppwriteService);
  private blogService = inject(BlogFacade);
  private viewCounter = inject(ViewCounterService);
  private authorFacade = inject(AuthorFacade);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private platformId = inject(PLATFORM_ID);
  private fb = inject(FormBuilder);
  profileForm = this.fb.group({ name: ['', Validators.required] });

  async ngOnInit() {
    this.setInitialTab();
    try {
      const user = await this.auth.waitForSession();
      if (!user) {
        this.router.navigate(['/']);
        return;
      }
      this.currentUser.set(user);
      this.profileForm.patchValue({ name: user.name });
      await this.refreshVerificationStatus();
    } catch {
      this.router.navigate(['/']);
      return;
    } finally {
      this.isLoading.set(false);
    }
    await this.loadPosts();
  }

  async refreshVerificationStatus() {
    const user = this.currentUser();
    if (!user) return;
    try {
      const authors = await this.authorFacade.getAuthors(true);
      const authorRecord = authors.find((a) => a.userId === user.$id);
      this.isManuallyVerified.set(authorRecord?.isVerified || false);
      this.canPost.set(authorRecord?.canPost || false);
    } catch (e) {
      console.error('Failed to sync verification status:', e);
    }
  }

  async loadPosts() {
    this.postsLoading.set(true);
    try {
      const fetched = await this.blogService.getPosts();
      this.allPosts.set(fetched);
      // Fetch view counts in background
      const slugs = fetched.map((p) => p.slug);
      this.viewCounter.getViewCounts(slugs).then((counts) => this.viewCounts.set(counts));
    } catch (e) {
      console.error('Failed to load posts:', e);
    } finally {
      this.postsLoading.set(false);
    }
  }

  selectTab(tab: 'posts' | 'media' | 'profile' | 'security') {
    if (this.activeTab() === tab) {
      this.isMobileMenuOpen.set(false);
      return;
    }

    this.isNavigating.set(true);
    this.isMobileMenuOpen.set(false);

    // Snappy transition
    setTimeout(() => {
      this.activeTab.set(tab);
    if (isPlatformBrowser(this.platformId)) {
      sessionStorage.setItem('guest_active_tab', tab);
    }
      this.router.navigate([], {
        relativeTo: this.route,
        queryParams: { tab },
        queryParamsHandling: 'merge',
        replaceUrl: true,
      });
      setTimeout(() => {
        this.isNavigating.set(false);
      }, 150);
    }, 50);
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
    if (!post?.$id) return;
    this.isDeleting.set(true);
    try {
      await this.blogService.deletePost(post.$id);
      this.closeDeleteModal();
      await this.loadPosts();
    } catch (e) {
      console.error('Failed to delete post:', e);
    } finally {
      this.isDeleting.set(false);
    }
  }

  async sendVerificationEmail() {
    this.isSaving.set(true);
    this.profileMsg.set(null);
    try {
      await this.auth.createVerification();
      this.profileMsg.set({
        type: 'success',
        text: 'Verification email sent! Please check your inbox.',
      });
    } catch (e: any) {
      this.profileMsg.set({
        type: 'error',
        text: e.message || 'Failed to send verification email.',
      });
    } finally {
      this.isSaving.set(false);
    }
  }

  async logout() {
    await this.auth.logout();
  }

  private setInitialTab() {
    const tabParam = this.route.snapshot.queryParamMap.get('tab');
    if (this.isValidTab(tabParam)) {
      this.activeTab.set(tabParam);
      if (isPlatformBrowser(this.platformId)) {
        sessionStorage.setItem('guest_active_tab', tabParam);
      }
      return;
    }

    if (!isPlatformBrowser(this.platformId)) return;
    const stored = sessionStorage.getItem('guest_active_tab');
    if (this.isValidTab(stored)) {
      this.activeTab.set(stored);
    }
  }

  private isValidTab(value: string | null): value is 'posts' | 'media' | 'profile' | 'security' {
    return value === 'posts' || value === 'media' || value === 'profile' || value === 'security';
  }
}
