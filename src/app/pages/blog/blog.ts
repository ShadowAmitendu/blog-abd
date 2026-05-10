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
export class Blog implements OnInit {
  private blogService = inject(BlogFacade);

  readonly pageSize = 6;
  currentPage = 1;
  posts: IBlogPost[] = [];
  isLoading = signal(true);

  async ngOnInit() {
    this.isLoading.set(true);
    this.posts = await this.blogService.getPosts();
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
