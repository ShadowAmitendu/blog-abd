import { CommonModule } from '@angular/common';
import {
  Component,
  DestroyRef,
  inject,
  OnDestroy,
  OnInit,
  signal,
  PLATFORM_ID,
} from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { DomSanitizer, SafeHtml, Title } from '@angular/platform-browser';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Page } from '../../shared/components/page/page';
import { GiscusComponent } from '../../shared/components/giscus/giscus';
import { RelatedPosts } from '../../shared/components/related-posts/related-posts';
import { BlogNav } from '../../shared/components/blog-nav/blog-nav';
import { IBlogPost } from '../../core/models/blog-post.interface';
import { BlogFacade } from '../../core/services/blog-facade.service';
import { SiteConfigService } from '../../core/services/site-config.service';
import { ViewCounterService } from '../../core/services/view-counter';
import { environment } from '../../../environments/environment';
import { AuthService } from '../../core/services/auth.service';
import { SeoService } from '../../core/services/seo.service';
import DOMPurify from 'dompurify';

@Component({
  selector: 'app-blog-post',
  imports: [CommonModule, RouterLink, Page, GiscusComponent, RelatedPosts, BlogNav],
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
export class BlogPostPage implements OnInit, OnDestroy {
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
  private seoService = inject(SeoService);
  private platformId = inject(PLATFORM_ID);
  private destroyRef = inject(DestroyRef);
  private loadVersion = 0;

  async ngOnInit() {
    this.route.paramMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((params) => {
      const slug = params.get('slug');
      void this.loadPost(slug);
    });
  }

  private async loadPost(slug: string | null): Promise<void> {
    const requestVersion = ++this.loadVersion;
    this.isLoading.set(true);
    this.post = undefined;
    this.parsedBody = null;
    this.viewCount.set(0);
    this.seoService.removeJsonLd();

    if (!slug) {
      this.isLoading.set(false);
      return;
    }

    const fetchedPost = await this.blogService.getPostBySlug(slug);
    if (requestVersion !== this.loadVersion) return;

    if (!fetchedPost) {
      this.isLoading.set(false);
      return;
    }

    const isNotPublic = fetchedPost.status === 'draft' || fetchedPost.status === 'scheduled';
    const isUserAuthenticated = !!this.auth.currentUser();

    if (isNotPublic && !isUserAuthenticated) {
      // Unauthenticated visitors should not see draft or scheduled posts
      this.isLoading.set(false);
      return;
    }

    this.post = fetchedPost;
    this.titleService.setTitle(`${this.post.title} :: ${environment.siteName}`);

    // Body is HTML from WYSIWYG editor — sanitize to prevent XSS
    const htmlBody = this.post.body.join('');
    const cleanHtml = isPlatformBrowser(this.platformId)
      ? DOMPurify.sanitize(htmlBody, {
          ADD_TAGS: ['iframe'],
          ADD_ATTR: [
            'allow',
            'allowfullscreen',
            'frameborder',
            'scrolling',
            'class',
            'style',
            'data-value',
            'target',
          ],
          ALLOWED_URI_REGEXP: /^(?:(?:https?|mailto|tel):|[^a-z]|[a-z+.\-]+(?:[^a-z+.\-:]|$))/i,
        })
      : htmlBody; // SSR: no window/DOMPurify, Angular sanitizer handles it
    this.parsedBody = this.sanitizer.bypassSecurityTrustHtml(cleanHtml);

    // Record view (non-blocking) only in the browser
    if (isPlatformBrowser(this.platformId)) {
      this.viewCounter.recordView(this.post.slug).then((count) => {
        if (requestVersion === this.loadVersion) {
          this.viewCount.set(count);
        }
      });
    }

    // Set JSON-LD Structured Data
    const origin = isPlatformBrowser(this.platformId)
      ? window.location.origin
      : 'https://amitendu.com';
    this.seoService.setJsonLd({
      '@context': 'https://schema.org',
      '@type': 'Article',
      headline: this.post.title,
      image: this.post.coverImage ? [this.post.coverImage] : [],
      datePublished: new Date(this.post.date).toISOString(),
      author: [
        {
          '@type': 'Person',
          name: this.post.authorName || 'Amitendu',
          url: origin + '/about',
        },
      ],
    });

    this.isLoading.set(false);
  }

  ngOnDestroy() {
    this.seoService.removeJsonLd();
  }
}
