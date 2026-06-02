import { isPlatformBrowser } from '@angular/common';
import { Injectable, PLATFORM_ID, SecurityContext, inject } from '@angular/core';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import DOMPurify from 'dompurify';

const TRUSTED_IFRAME_HOSTS = new Set([
  'www.youtube.com',
  'youtube.com',
  'www.youtube-nocookie.com',
  'youtube-nocookie.com',
  'player.vimeo.com',
]);

@Injectable({ providedIn: 'root' })
export class HtmlSanitizerService {
  private readonly angularSanitizer = inject(DomSanitizer);
  private readonly platformId = inject(PLATFORM_ID);

  sanitizeBlogHtml(html: string): string {
    if (!isPlatformBrowser(this.platformId)) {
      return this.angularSanitizer.sanitize(SecurityContext.HTML, html) ?? '';
    }

    DOMPurify.addHook('afterSanitizeAttributes', this.hardenAttributes);

    try {
      return DOMPurify.sanitize(html, {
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
          'rel',
        ],
        ALLOWED_URI_REGEXP:
          /^(?:(?:https?|mailto|tel):|\/(?!\/)|#|\.\/|\.\.\/|[^a-z+.\-:]|[a-z+.\-]+(?:[^a-z+.\-:]|$))/i,
      });
    } finally {
      DOMPurify.removeHook('afterSanitizeAttributes');
    }
  }

  trustBlogHtml(html: string): SafeHtml {
    return this.angularSanitizer.bypassSecurityTrustHtml(this.sanitizeBlogHtml(html));
  }

  private hardenAttributes(node: Element): void {
    if (node.tagName === 'A' && node.getAttribute('target') === '_blank') {
      node.setAttribute('rel', 'noopener noreferrer');
    }

    if (node.tagName !== 'IFRAME') return;

    const src = node.getAttribute('src');
    if (!src || !HtmlSanitizerService.isTrustedIframeSrc(src)) {
      node.remove();
      return;
    }

    node.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-presentation');
    node.setAttribute('referrerpolicy', 'strict-origin-when-cross-origin');
    node.setAttribute('loading', 'lazy');
    node.setAttribute('allowfullscreen', 'true');
  }

  private static isTrustedIframeSrc(src: string): boolean {
    try {
      const url = new URL(src, window.location.origin);
      return url.protocol === 'https:' && TRUSTED_IFRAME_HOSTS.has(url.hostname.toLowerCase());
    } catch {
      return false;
    }
  }
}
