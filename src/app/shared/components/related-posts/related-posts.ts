import { Component, Input, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { BlogFacade } from '../../../core/services/blog-facade.service';
import { IBlogPost } from '../../../core/models/blog-post.interface';

@Component({
  selector: 'app-related-posts',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './related-posts.html',
  styleUrl: './related-posts.css'
})
export class RelatedPosts implements OnInit {
  @Input() currentSlug!: string;
  @Input() tag!: string;
  
  private blogFacade = inject(BlogFacade);
  relatedPosts = signal<IBlogPost[]>([]);

  async ngOnInit() {
    // Fetch posts (this will hit the fast local cache via the facade)
    const allPosts = await this.blogFacade.getPosts(false, false);
    const related = allPosts
      .filter(p => p.tag === this.tag && p.slug !== this.currentSlug)
      .slice(0, 3);
    
    this.relatedPosts.set(related);
  }
}
