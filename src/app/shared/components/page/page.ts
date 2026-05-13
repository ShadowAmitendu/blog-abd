import { CommonModule } from '@angular/common';
import {
  AfterViewInit,
  Component,
  ElementRef,
  inject,
  Input,
  OnDestroy,
  OnInit,
  signal,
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
 *
 * Content is projected via `<ng-content>` — the component wraps the
 * body HTML produced by the Quill WYSIWYG editor.
 */
@Component({
  selector: 'app-page',
  imports: [CommonModule, RouterLink],
  templateUrl: './page.html',
  styleUrl: './page.css',
})
export class Page implements OnInit, AfterViewInit, OnDestroy {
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
  titleFontFamily = '';
  linkCopied = signal(false);
  private el = inject(ElementRef);
  private observer?: MutationObserver;

  ngOnInit() {
    if (this.titleFont) {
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
    this.processContent();

    this.observer = new MutationObserver((mutations) => {
      // Re-run processing if DOM nodes are added
      for (const m of mutations) {
        if (m.addedNodes.length > 0) {
          this.processContent();
          break;
        }
      }
    });

    this.observer.observe(this.el.nativeElement, { childList: true, subtree: true });
  }

  ngOnDestroy() {
    if (this.observer) {
      this.observer.disconnect();
    }
  }

  currentUrl(): string {
    return encodeURIComponent(window.location.href);
  }

  encodeText(text: string): string {
    return encodeURIComponent(text);
  }

  copyLink() {
    navigator.clipboard.writeText(window.location.href);
    this.linkCopied.set(true);
    setTimeout(() => this.linkCopied.set(false), 2000);
  }

  canNativeShare(): boolean {
    return !!navigator.share;
  }

  nativeShare() {
    navigator
      .share({
        title: this.title,
        url: window.location.href,
      })
      .catch(() => {});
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
      btn.innerHTML = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1"/></svg>`;
      btn.title = 'Copy code';

      btn.addEventListener('click', () => {
        const code = codeEl.textContent || '';
        navigator.clipboard.writeText(code).then(() => {
          btn.innerHTML = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>`;
          btn.classList.add('copied');
          setTimeout(() => {
            btn.innerHTML = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1"/></svg>`;
            btn.classList.remove('copied');
          }, 2000);
        });
      });

      pre.appendChild(btn);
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
