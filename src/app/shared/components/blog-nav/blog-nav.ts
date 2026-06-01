import { Component, Input, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { BlogFacade } from '../../../core/services/blog-facade.service';
import { IBlogPost } from '../../../core/models/blog-post.interface';

/**
 * Displays chronological prev/next navigation and a latest-posts sidebar
 * below the article body but above the Discussion section.
 *
 * Usage:
 * ```html
 * <app-blog-nav [currentSlug]="post.slug"></app-blog-nav>
 * ```
 */
@Component({
  selector: 'app-blog-nav',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './blog-nav.html',
  styleUrl: './blog-nav.css',
  host: { class: 'block' },
})
export class BlogNav implements OnInit {
  @Input() currentSlug!: string;

  private blogFacade = inject(BlogFacade);

  prevPost = signal<IBlogPost | null>(null);
  nextPost = signal<IBlogPost | null>(null);
  latestPosts = signal<IBlogPost[]>([]);

  async ngOnInit() {
    const allPosts = await this.blogFacade.getPosts(false, false);

    // Posts are ordered newest-first from the facade
    const currentIndex = allPosts.findIndex((p) => p.slug === this.currentSlug);
    if (currentIndex === -1) return;

    // "Next" = newer post (lower index), "Prev" = older post (higher index)
    if (currentIndex > 0) {
      this.nextPost.set(allPosts[currentIndex - 1]);
    }
    if (currentIndex < allPosts.length - 1) {
      this.prevPost.set(allPosts[currentIndex + 1]);
    }

    // Latest 4 posts excluding the current one
    this.latestPosts.set(allPosts.filter((p) => p.slug !== this.currentSlug).slice(0, 4));
  }
}
