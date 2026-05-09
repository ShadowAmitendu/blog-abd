import { CommonModule } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { Page } from '../../shared/components/page/page';
import { BlogPost } from '../../core/models/blog.model';
import { BlogService } from '../../core/services/blog.service';
import { SiteConfigService } from '../../core/services/site-config.service';
import { environment } from '../../../environments/environment';

@Component({
  selector: 'app-blog-post',
  imports: [CommonModule, RouterLink, Page],
  templateUrl: './blog-post.html',
  styleUrl: './blog-post.css',
})
export class BlogPostPage implements OnInit {
  private route = inject(ActivatedRoute);
  private titleService = inject(Title);
  private blogService = inject(BlogService);
  private siteConfigService = inject(SiteConfigService);
  private sanitizer = inject(DomSanitizer);

  config = this.siteConfigService.config;

  post?: BlogPost;
  parsedBody: SafeHtml | null = null;
  isLoading = signal(true);

  async ngOnInit() {
    this.isLoading.set(true);
    const slug = this.route.snapshot.paramMap.get('slug');
    if (slug) {
      const fetchedPost = await this.blogService.getPostBySlug(slug);
      if (fetchedPost) {
        this.post = fetchedPost;
        this.titleService.setTitle(`${this.post.title} :: ${environment.siteName}`);
        
        // Body is HTML from WYSIWYG editor
        const htmlBody = this.post.body.join('');
        this.parsedBody = this.sanitizer.bypassSecurityTrustHtml(htmlBody);
      }
    }
    this.isLoading.set(false);
  }
}
