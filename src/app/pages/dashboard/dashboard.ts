import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { AuthService } from '../../core/services/auth.service';
import { BlogService } from '../../core/services/blog.service';
import { BlogPost } from '../../core/models/blog.model';
import { Button } from '../../shared/components/button/button';

@Component({
  selector: 'app-dashboard',
  imports: [CommonModule, RouterLink, ReactiveFormsModule, Button],
  templateUrl: './dashboard.html'
})
export class Dashboard implements OnInit {
  auth = inject(AuthService);
  private blogService = inject(BlogService);
  private fb = inject(FormBuilder);

  activeTab = signal<'posts' | 'settings'>('posts');
  posts = signal<BlogPost[]>([]);
  isLoading = signal(true);
  isSaving = signal(false);

  // Password Update Form
  passwordForm = this.fb.group({
    oldPassword: ['', Validators.required],
    newPassword: ['', [Validators.required, Validators.minLength(8)]]
  });
  pwdUpdateMessage = signal<{ type: 'success' | 'error', text: string } | null>(null);

  // Modal states for delete only
  isDeleteModalOpen = signal(false);
  postToDelete = signal<BlogPost | null>(null);

  async ngOnInit() {
    await this.loadPosts();
  }

  async loadPosts() {
    this.isLoading.set(true);
    const fetched = await this.blogService.getPosts();
    this.posts.set(fetched);
    this.isLoading.set(false);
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

  // --- Delete ---
  openDeleteModal(post: BlogPost) {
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
