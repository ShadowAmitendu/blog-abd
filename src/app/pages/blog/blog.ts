import { CommonModule } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IBlogPost } from '../../core/models/blog-post.interface';
import { BlogFacade } from '../../core/services/blog-facade.service';
import { NgIconComponent, provideIcons } from '@ng-icons/core';
import {
  heroChevronDoubleLeftSolid,
  heroChevronDoubleRightSolid,
  heroChevronLeftSolid,
  heroChevronRightSolid,
} from '@ng-icons/heroicons/solid';

@Component({
  selector: 'app-blog',
  imports: [CommonModule, RouterLink, NgIconComponent],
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
 * Blog index page with paginated post listing.
 *
 * Fetches all posts from {@link BlogFacade} and displays them in a
 * responsive card grid with client-side pagination (6 posts per page).
 * Each card shows the cover image, tag, title, excerpt, date, and
 * estimated read time.
 */
export class Blog implements OnInit {
  private blogService = inject(BlogFacade);

  /** Number of posts displayed per page. */
  readonly pageSize = 6;

  /** Current 1-based page index. */
  currentPage = 1;

  /** Full list of posts (fetched once on init). */
  posts: IBlogPost[] = [];

  /** Whether the initial data load is in progress. */
  isLoading = signal(true);

  async ngOnInit() {
    this.isLoading.set(true);
    const allPosts = await this.blogService.getPosts();
    this.posts = allPosts.filter(p => p.isPublished !== false);
    this.isLoading.set(false);
  }

  get totalPages(): number {
    return Math.ceil(this.posts.length / this.pageSize) || 1;
  }

  get pages(): number[] {
    return Array.from({ length: this.totalPages }, (_, i) => i + 1);
  }

  get pagedPosts() {
    const startIndex = (this.currentPage - 1) * this.pageSize;
    return this.posts.slice(startIndex, startIndex + this.pageSize);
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
