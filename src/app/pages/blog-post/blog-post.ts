import { CommonModule } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import { DomSanitizer, SafeHtml, Title } from '@angular/platform-browser';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Page } from '../../shared/components/page/page';
import { GiscusComponent } from '../../shared/components/giscus/giscus';
import { IBlogPost } from '../../core/models/blog-post.interface';
import { BlogFacade } from '../../core/services/blog-facade.service';
import { SiteConfigService } from '../../core/services/site-config.service';
import { ViewCounterService } from '../../core/services/view-counter';
import { environment } from '../../../environments/environment';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-blog-post',
  imports: [CommonModule, RouterLink, Page, GiscusComponent],
  templateUrl: './blog-post.html',
  styleUrl: './blog-post.css',
})
/**
 * Individual blog post reader page.
 *
 * Resolves the post by URL slug, sets the document title, sanitises
 * the WYSIWYG HTML body for rendering, and records a page view via
 * the {@link ViewCounterService}. Delegates presentation to the
 * shared {@link Page} layout component.
 */
export class BlogPostPage implements OnInit {
  post?: IBlogPost;
  parsedBody: SafeHtml | null = null;
  isLoading = signal(true);
  viewCount = signal(0);
  private route = inject(ActivatedRoute);
  private titleService = inject(Title);
  private blogService = inject(BlogFacade);
  private siteConfigService = inject(SiteConfigService);
  config = this.siteConfigService.config;
  private viewCounter = inject(ViewCounterService);
  private sanitizer = inject(DomSanitizer);
  private auth = inject(AuthService);

  async ngOnInit() {
    this.isLoading.set(true);
    const slug = this.route.snapshot.paramMap.get('slug');
    if (slug) {
      const fetchedPost = await this.blogService.getPostBySlug(slug);
      if (fetchedPost) {
        const isNotPublic = fetchedPost.status === 'draft' || fetchedPost.status === 'scheduled';
        const isUserAuthenticated = !!this.auth.currentUser();

        if (isNotPublic && !isUserAuthenticated) {
          // Unauthenticated visitors should not see draft or scheduled posts
          this.post = undefined;
        } else {
          this.post = fetchedPost;
          this.titleService.setTitle(`${this.post.title} :: ${environment.siteName}`);

          // Body is HTML from WYSIWYG editor
          const htmlBody = this.post.body.join('');
          this.parsedBody = this.sanitizer.bypassSecurityTrustHtml(htmlBody);

          // Record view (non-blocking)
          this.viewCounter.recordView(this.post.slug).then((count) => {
            this.viewCount.set(count);
          });
        }
      }
    }
    this.isLoading.set(false);
  }
}
