import { CommonModule } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IBlogPost } from '../../core/models/blog-post.interface';
import { BlogFacade } from '../../core/services/blog-facade.service';
import { provideIcons } from '@ng-icons/core';
import {
  heroChevronDoubleLeftSolid,
  heroChevronDoubleRightSolid,
  heroChevronLeftSolid,
  heroChevronRightSolid,
} from '@ng-icons/heroicons/solid';

@Component({
  selector: 'app-blog',
  imports: [CommonModule, RouterLink],
  providers: [
    provideIcons({
      heroChevronDoubleLeftSolid,
      heroChevronDoubleRightSolid,
      heroChevronLeftSolid,
      heroChevronRightSolid,
    }),
  ],
  templateUrl: './blog.html',
  styleUrl: './blog.css',
})
/**
 * Blog index page with paginated post listing and tag carousel.
 *
 * Fetches all posts from {@link BlogFacade} and displays them in a
 * responsive card grid with client-side pagination (6 posts per page).
 * Each card shows the cover image, tag, title, excerpt, date, and
 * estimated read time.
 *
 * A horizontal tag carousel allows instant filtering by category.
 */
export class Blog implements OnInit {
  /** Number of posts displayed per page. */
  readonly pageSize = 6;
  /** Current 1-based page index. */
  currentPage = 1;
  /** Full list of posts (fetched once on init). */
  posts: IBlogPost[] = [];
  /** Current search query for live filtering. */
  searchQuery = signal('');
  /** Currently selected tag for carousel filtering. */
  selectedTag = signal<string>('All');
  /** Toggle state for mobile search bar visibility */
  isSearchVisibleMobile = signal(false);
  /** Whether the initial data load is in progress. */
  isLoading = signal(true);
  private blogService = inject(BlogFacade);

  /** Compute unique tags from all posts for the carousel. */
  get availableTags(): string[] {
    const tags = new Set<string>();
    this.posts.forEach((p) => {
      if (p.tag) tags.add(p.tag);
    });
    return ['All', ...Array.from(tags)];
  }

  get filteredPosts(): IBlogPost[] {
    const q = this.searchQuery().toLowerCase().trim();
    const tag = this.selectedTag();
    return this.posts.filter((p) => {
      const matchesSearch =
        !q ||
        (p.title || '').toLowerCase().includes(q) ||
        (p.excerpt || '').toLowerCase().includes(q) ||
        (p.tag || '').toLowerCase().includes(q);
      const matchesTag = tag === 'All' || (p.tag || '').toLowerCase() === tag.toLowerCase();
      return matchesSearch && matchesTag;
    });
  }

  get totalPages(): number {
    return Math.ceil(this.filteredPosts.length / this.pageSize) || 1;
  }

  get pages(): number[] {
    return Array.from({ length: this.totalPages }, (_, i) => i + 1);
  }

  get pagedPosts() {
    const startIndex = (this.currentPage - 1) * this.pageSize;
    return this.filteredPosts.slice(startIndex, startIndex + this.pageSize);
  }

  async ngOnInit() {
    this.isLoading.set(true);
    const allPosts = await this.blogService.getPosts();
    this.posts = allPosts.filter((p) => p.isPublished !== false);
    this.isLoading.set(false);
  }

  setSearchQuery(event: Event): void {
    const target = event.target as HTMLInputElement;
    this.searchQuery.set(target.value);
    this.currentPage = 1; // Reset to page 1 on search
  }

  selectTag(tag: string): void {
    this.selectedTag.set(tag);
    this.currentPage = 1;
  }

  toggleMobileSearch(): void {
    this.isSearchVisibleMobile.set(!this.isSearchVisibleMobile());
    // If closed, clear the search query so posts return
    if (!this.isSearchVisibleMobile()) {
      this.searchQuery.set('');
    }
  }

  setPage(page: number): void {
    if (page >= 1 && page <= this.totalPages) {
      this.currentPage = page;
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  goPrev(): void {
    this.setPage(this.currentPage - 1);
  }

  goNext(): void {
    this.setPage(this.currentPage + 1);
  }
}
