import { Component, computed, inject, Input, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { BlogFacade } from '../../../../core/services/blog-facade.service';
import { ViewCounterService } from '../../../../core/services/view-counter';
import { AuthService } from '../../../../core/services/auth.service';
import { IBlogPost } from '../../../../core/models/blog-post.interface';

@Component({
  selector: 'app-manage-posts',
  imports: [CommonModule, RouterLink],
  templateUrl: './manage-posts.html',
  styleUrls: ['./manage-posts.css'],
})
export class ManagePosts implements OnInit {
  @Input() canCreate = true;
  posts = signal<IBlogPost[]>([]);
  isLoading = signal(true);
  isSaving = signal(false);
  viewCounts = signal<Map<string, number>>(new Map());
  isAdmin = computed(() => this.auth.currentUser()?.labels?.includes('admin') ?? false);
  visiblePosts = computed(() => {
    const posts = this.posts();
    if (this.isAdmin()) return posts;
    const userName = this.normalizeName(this.auth.currentUser()?.name);
    if (!userName) return [];
    return posts.filter((post) => this.isPostOwner(post, userName));
  });
  totalViews = computed(() => {
    let total = 0;
    const visible = this.visiblePosts();
    const counts = this.viewCounts();
    for (const post of visible) {
      total += counts.get(post.slug) || 0;
    }
    return total;
  });
  // Pagination
  currentPage = signal(1);
  pageSize = signal(15);
  totalPages = computed(() => {
    if (this.pageSize() === -1) return 1;
    return Math.ceil(this.visiblePosts().length / this.pageSize()) || 1;
  });
  paginatedPosts = computed(() => {
    const visible = this.visiblePosts();
    if (this.pageSize() === -1) return visible;
    const start = (this.currentPage() - 1) * this.pageSize();
    return visible.slice(start, start + this.pageSize());
  });
  // --- Delete Post ---
  isDeleteModalOpen = signal(false);
  postToDelete = signal<IBlogPost | null>(null);

  public auth = inject(AuthService);
  private blogService = inject(BlogFacade);
  private viewCounter = inject(ViewCounterService);

  async ngOnInit() {
    await this.loadPosts();
  }

  async loadPosts() {
    this.isLoading.set(true);
    const fetched = await this.blogService.getPosts();
    this.posts.set(fetched);
    this.isLoading.set(false);

    // Fetch view counts in background
    const slugs = fetched.map((p) => p.slug);
    this.viewCounter.getViewCounts(slugs).then((counts) => {
      this.viewCounts.set(counts);
    });
  }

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

  openDeleteModal(post: IBlogPost) {
    if (!this.isAdmin() && !this.isPostOwner(post)) return;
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
    if (!this.isAdmin() && !this.isPostOwner(post)) return;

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

  isPostOwner(post: IBlogPost, userName?: string): boolean {
    const normalizedUser = userName ?? this.normalizeName(this.auth.currentUser()?.name);
    if (!normalizedUser) return false;
    const normalizedAuthor = this.normalizeName(post.authorName);
    if (!normalizedAuthor) return false;
    const userFirst = normalizedUser.split(' ')[0] || '';
    const authorFirst = normalizedAuthor.split(' ')[0] || '';
    return (
      normalizedAuthor === normalizedUser ||
      normalizedAuthor.includes(userFirst) ||
      normalizedUser.includes(authorFirst)
    );
  }

  private normalizeName(value?: string): string {
    return (value || '').toLowerCase().trim();
  }
}
