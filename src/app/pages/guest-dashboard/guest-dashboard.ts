import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { AppwriteService } from '../../core/services/appwrite.service';
import { BlogFacade } from '../../core/services/blog-facade.service';
import { ViewCounterService } from '../../core/services/view-counter';
import { IBlogPost } from '../../core/models/blog-post.interface';
import { Button } from '../../shared/components/button/button';
import { FormField } from '../../shared/components/form-field/form-field';
import { Models } from 'appwrite';
import { AuthorFacade } from '../../core/services/author-facade.service';
import { SecuritySettings } from '../../shared/components/security-settings/security-settings';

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
  imports: [CommonModule, RouterLink, ReactiveFormsModule, Button, FormField, SecuritySettings],
  templateUrl: './guest-dashboard.html',
  styleUrl: './guest-dashboard.css',
})
export class GuestDashboard implements OnInit {
  currentUser = signal<Models.User<Models.Preferences> | null>(null);
  isLoading = signal(true);
  isMobileMenuOpen = signal(false);
  activeTab = signal<'posts' | 'profile' | 'security'>('posts');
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
  private appwrite = inject(AppwriteService);
  private blogService = inject(BlogFacade);
  private viewCounter = inject(ViewCounterService);
  private authorFacade = inject(AuthorFacade);
  private router = inject(Router);
  private fb = inject(FormBuilder);
  profileForm = this.fb.group({ name: ['', Validators.required] });

  async ngOnInit() {
    try {
      const user = await this.appwrite.account.get();
      this.currentUser.set(user);
      this.profileForm.patchValue({ name: user.name });

      // Check if admin has manually verified this author in the database
      const authors = await this.authorFacade.getAuthors();
      const authorRecord = authors.find((a) => a.userId === user.$id);
      this.isManuallyVerified.set(authorRecord?.isVerified || false);
      this.canPost.set(authorRecord?.canPost || false);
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
      const slugs = fetched.map((p) => p.slug);
      this.viewCounter.getViewCounts(slugs).then((counts) => this.viewCounts.set(counts));
    } catch (e) {
      console.error('Failed to load posts:', e);
    } finally {
      this.postsLoading.set(false);
    }
  }

  selectTab(tab: 'posts' | 'profile' | 'security') {
    this.activeTab.set(tab);
    this.isMobileMenuOpen.set(false);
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

  async logout() {
    try {
      await this.appwrite.account.deleteSession({ sessionId: 'current' });
    } catch (e) {
      console.error('Logout failed:', e);
    } finally {
      localStorage.removeItem('guestAuthorLoggedIn');
      localStorage.removeItem('guestAuthorName');
      this.router.navigate(['/']);
    }
  }
}
