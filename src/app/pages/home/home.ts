import { Component, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CommonModule } from '@angular/common';
import { environment } from '../../../environments/environment';
import { SiteConfigService } from '../../core/services/site-config.service';
import { BlogFacade } from '../../core/services/blog-facade.service';
import { IBlogPost } from '../../core/models/blog-post.interface';

@Component({
  selector: 'app-home',
  imports: [RouterLink, CommonModule],
  templateUrl: './home.html',
  styleUrl: './home.css',
})
/**
 * Landing page component.
 *
 * Displays a hero section and a grid of the three most recent blog posts.
 *
 * Data is pulled from {@link SiteConfigService} for dynamic hero content
 * and {@link BlogFacade} for the latest posts.
 */
export class Home implements OnInit {
  readonly siteName = environment.siteName;
  recentPosts = signal<IBlogPost[]>([]);
  private siteConfig = inject(SiteConfigService);
  config = this.siteConfig.config;
  private blogService = inject(BlogFacade);

  async ngOnInit() {
    const allPosts = await this.blogService.getPosts();
    const publishedPosts = allPosts.filter((p) => p.isPublished !== false);
    this.recentPosts.set(publishedPosts.slice(0, 3));
  }
}
