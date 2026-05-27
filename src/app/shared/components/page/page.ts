import { CommonModule, isPlatformBrowser } from '@angular/common';
import {
  AfterViewInit,
  Component,
  ElementRef,
  HostListener,
  inject,
  Input,
  OnDestroy,
  OnInit,
  ViewChild,
  signal,
  PLATFORM_ID,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import hljs from 'highlight.js/lib/core';
import katex from 'katex';

// Register only the languages you need to keep the bundle small
import javascript from 'highlight.js/lib/languages/javascript';
import typescript from 'highlight.js/lib/languages/typescript';
import xml from 'highlight.js/lib/languages/xml';
import css from 'highlight.js/lib/languages/css';
import json from 'highlight.js/lib/languages/json';
import python from 'highlight.js/lib/languages/python';
import bash from 'highlight.js/lib/languages/bash';
import java from 'highlight.js/lib/languages/java';
import sql from 'highlight.js/lib/languages/sql';
import markdown from 'highlight.js/lib/languages/markdown';
import csharp from 'highlight.js/lib/languages/csharp';
import go from 'highlight.js/lib/languages/go';
import { AudioReader } from '../audio-reader/audio-reader';

hljs.registerLanguage('javascript', javascript);
hljs.registerLanguage('typescript', typescript);
hljs.registerLanguage('html', xml);
hljs.registerLanguage('xml', xml);
hljs.registerLanguage('css', css);
hljs.registerLanguage('json', json);
hljs.registerLanguage('python', python);
hljs.registerLanguage('bash', bash);
hljs.registerLanguage('java', java);
hljs.registerLanguage('sql', sql);
hljs.registerLanguage('markdown', markdown);
hljs.registerLanguage('csharp', csharp);
hljs.registerLanguage('go', go);

/**
 * Full-width editorial blog post layout component.
 *
 * Renders a magazine-style article page with:
 * - A hero section (cover image with gradient overlay, or text-only fallback).
 * - Title with optional custom Google Font (loaded dynamically).
 * - Author byline with avatar and tagline.
 * - Floating social share sidebar (desktop) and bottom share bar.
 * - Automatic syntax highlighting via highlight.js and KaTeX formula rendering.
 * - "Copy code" buttons injected into every `<pre><code>` block.
 * - Reading progress bar anchored at the top of the viewport.
 * - Floating "scroll to top" button that appears after scrolling past 400px.
 *
 * Content is projected via `<ng-content>` — the component wraps the
 * body HTML produced by the Quill WYSIWYG editor.
 */
import { TocComponent } from '../toc/toc.component';

@Component({
  selector: 'app-page',
  imports: [CommonModule, RouterLink, AudioReader, TocComponent],
  templateUrl: './page.html',
  styleUrl: './page.css',
})
export class Page implements OnInit, AfterViewInit, OnDestroy {
  @Input() slug = '';
  @Input() title = '';
  @Input() subtitle = '';
  @Input() tag = '';
  @Input() tagClass = '';
  @Input() date = '';
  @Input() readTime = '5 min read';
  @Input() authorName = 'Amitendu';
  @Input() authorAvatar = '/images/amitendu.jpg';
  @Input() authorTagline = 'Author / Engineer';
  @Input() titleFont = '';
  @Input() coverImage?: string =
    'https://images.unsplash.com/photo-1550439062-609e1531270e?q=80&w=2000&auto=format&fit=crop';
  @Input() viewCount = 0;
  @Input() showToc = false;
  titleFontFamily = '';
  linkCopied = signal(false);

  /** Reading progress percentage (0–100). */
  readingProgress = signal(0);

  /** Whether to show the floating scroll-to-top button. */
  showScrollTop = signal(false);

  /** Whether to show the floating TOC on the right. */
  floatingTocVisible = signal(false);
  floatingTocMinimized = signal(false);
  @ViewChild('inlineToc') inlineToc?: ElementRef;

  /** Image lightbox state. */
  lightboxImageSrc = signal<string | null>(null);

  private el = inject(ElementRef);
  private platformId = inject(PLATFORM_ID);
  private observer?: MutationObserver;

  ngOnInit() {
    if (this.titleFont && isPlatformBrowser(this.platformId)) {
      this.titleFontFamily = `'${this.titleFont}', serif`;
      const existingLink = document.querySelector(`link[data-font="${this.titleFont}"]`);
      if (!existingLink) {
        const link = document.createElement('link');
        link.rel = 'stylesheet';
        link.href = `https://fonts.googleapis.com/css2?family=${this.titleFont.replace(/ /g, '+')}:wght@400;700&display=swap`;
        link.setAttribute('data-font', this.titleFont);
        document.head.appendChild(link);
      }
    }
  }

  ngAfterViewInit() {
    if (!isPlatformBrowser(this.platformId)) return;

    this.processContent();
    
    this.observer = new MutationObserver((mutations) => {
      let hasRealAdditions = false;
      for (const m of mutations) {
        if (m.addedNodes.length > 0) {
          // Check if the added nodes are not our copy buttons
          const realNodes = Array.from(m.addedNodes).filter((node) => {
            if (node instanceof HTMLElement) {
              return !node.classList.contains('code-copy-btn');
            }
            return true;
          });
          if (realNodes.length > 0) {
            hasRealAdditions = true;
            break;
          }
        }
      }

      if (hasRealAdditions) {
        this.processContent();
      }
    });

    this.observer.observe(this.el.nativeElement, { childList: true, subtree: true });
  }

  ngOnDestroy() {
    if (this.observer) {
      this.observer.disconnect();
    }
  }

  /** Track scroll position for the reading progress bar and scroll-to-top. */
  @HostListener('window:scroll', [])
  onWindowScroll(): void {
    const scrollPos = window.scrollY;
    const totalHeight =
      document.documentElement.scrollHeight - document.documentElement.clientHeight;
    this.readingProgress.set(
      totalHeight > 0 ? Math.min((scrollPos / totalHeight) * 100, 100) : 0,
    );
    this.showScrollTop.set(scrollPos > 400);

    // Show floating TOC when inline TOC scrolls completely out of view upwards
    if (this.inlineToc?.nativeElement) {
      const rect = this.inlineToc.nativeElement.getBoundingClientRect();
      this.floatingTocVisible.set(rect.bottom < 100); // Trigger slightly before it fully leaves or exactly when it does
    }
  }

  toggleFloatingToc(): void {
    this.floatingTocMinimized.update(v => !v);
  }

  openLightbox(src: string): void {
    this.lightboxImageSrc.set(src);
    document.body.style.overflow = 'hidden';
  }

  closeLightbox(): void {
    this.lightboxImageSrc.set(null);
    document.body.style.overflow = '';
  }

  /** Smooth-scroll to the top of the page. */
  scrollToTop(): void {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  currentUrl(): string {
    if (isPlatformBrowser(this.platformId)) {
      return encodeURIComponent(window.location.href);
    }
    return '';
  }

  encodeText(text: string): string {
    return encodeURIComponent(text);
  }

  copyLink() {
    if (isPlatformBrowser(this.platformId)) {
      navigator.clipboard.writeText(window.location.href);
      this.linkCopied.set(true);
      setTimeout(() => this.linkCopied.set(false), 2000);
    }
  }

  canNativeShare(): boolean {
    return isPlatformBrowser(this.platformId) && !!navigator.share;
  }

  nativeShare() {
    if (isPlatformBrowser(this.platformId) && navigator.share) {
      navigator
        .share({
          title: this.title,
          url: window.location.href,
        })
        .catch(() => {});
    }
  }

  /**
   * Applies syntax highlighting, copy buttons, and KaTeX formula rendering.
   */
  private processContent(): void {
    const container: HTMLElement = this.el.nativeElement;
    const codeBlocks = container.querySelectorAll('pre code');

    codeBlocks.forEach((codeEl) => {
      // ── Syntax Highlighting ──
      hljs.highlightElement(codeEl as HTMLElement);

      // ── Copy Button ──
      const pre = codeEl.parentElement;
      if (!pre || pre.querySelector('.code-copy-btn')) return;

      // Make pre relative for absolute positioning of the button
      pre.style.position = 'relative';

      const btn = document.createElement('button');
      btn.className = 'code-copy-btn';
      btn.innerHTML = `<span class="material-symbols-outlined !text-base">content_copy</span>`;
      btn.title = 'Copy code';

      btn.addEventListener('click', () => {
        const code = codeEl.textContent || '';
        navigator.clipboard.writeText(code).then(() => {
          btn.innerHTML = `<span class="material-symbols-outlined !text-base">check</span>`;
          btn.classList.add('copied');
          setTimeout(() => {
            btn.innerHTML = `<span class="material-symbols-outlined !text-base">content_copy</span>`;
            btn.classList.remove('copied');
          }, 2000);
        });
      });

      pre.appendChild(btn);
    });

    // ── Image Protection & Lightbox ──
    const images = container.querySelectorAll('.blog-content img, .blog-body img');
    images.forEach((img: Element) => {
      const imgEl = img as HTMLImageElement;
      if (imgEl.dataset['lightboxReady']) return;
      imgEl.dataset['lightboxReady'] = 'true';

      // Prevent right-click download
      imgEl.addEventListener('contextmenu', (e) => e.preventDefault());
      // Prevent drag-to-save
      imgEl.setAttribute('draggable', 'false');
      imgEl.style.userSelect = 'none';
      imgEl.style.webkitUserSelect = 'none';
      // Clickable cursor
      imgEl.style.cursor = 'zoom-in';

      // Open lightbox on click
      imgEl.addEventListener('click', () => {
        this.openLightbox(imgEl.src);
      });
    });

    // ── Formula Rendering ──
    const formulas = container.querySelectorAll('.ql-formula');
    if (formulas.length > 0) {
      console.log(`Found ${formulas.length} formulas to render`);
    }

    formulas.forEach((formulaSpan) => {
      const latex = formulaSpan.getAttribute('data-value');
      if (latex) {
        try {
          katex.render(latex, formulaSpan as HTMLElement, {
            throwOnError: false,
            displayMode: false,
          });
        } catch (e) {
          console.error('KaTeX render error:', e);
        }
      }
    });
  }
}
