import { Component, ElementRef, inject, input, OnDestroy, afterNextRender, PLATFORM_ID, signal, effect } from '@angular/core';
import { CommonModule, isPlatformBrowser, DOCUMENT } from '@angular/common';
import { ThemeService } from '../../../core/services/theme.service';

@Component({
  selector: 'app-giscus',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="giscus-wrapper">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div class="flex items-center gap-4">
          <div
            class="flex items-center justify-center w-10 h-10 rounded-xl bg-primary/5 border border-primary/20 text-primary"
          >
            <span class="material-symbols-outlined !text-2xl">chat</span>
          </div>
          <div>
            <h3 class="text-lg font-serif font-bold text-ink">Discussion</h3>
            <p class="text-[9px] text-muted-soft uppercase tracking-[0.2em] font-bold">
              Community Thoughts
            </p>
          </div>
        </div>

        <button
          (click)="refreshComments()"
          [disabled]="cooldown() > 0"
          class="group relative overflow-hidden flex items-center gap-2.5 px-4 py-2 rounded-lg border border-hairline bg-surface-card text-muted transition-all hover:border-primary/40 hover:text-primary disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <span
            class="material-symbols-outlined !text-sm transition-transform group-hover:rotate-180 duration-700"
            [class.animate-spin]="isRefreshing()"
            >sync</span
          >
          <span class="text-[9px] font-bold tracking-[0.15em] uppercase whitespace-nowrap">
            {{ cooldown() > 0 ? 'Wait (' + cooldown() + 's)' : 'Refresh' }}
          </span>
          @if (cooldown() > 0) {
            <div
              class="absolute bottom-0 left-0 h-[1.5px] bg-primary/40 transition-all duration-1000 ease-linear"
              [style.width.%]="(cooldown() / 15) * 100"
            ></div>
          }
        </button>
      </div>

      <div class="giscus-container rounded-2xl min-h-[300px]"></div>
    </div>
  `,
  styles: [
    `
      :host {
        display: block;
        width: 100%;
      }
      .giscus-wrapper {
        position: relative;
        width: 100%;
      }
      .giscus-container {
        width: 100%;
      }
      :host ::ng-deep .giscus-frame {
        width: 100% !important;
      }
    `,
  ],
})
export class GiscusComponent implements OnDestroy {
  /** The blog post slug used to map this comment section to a specific GitHub Discussion. */
  slug = input<string>('');
  cooldown = signal(0);
  isRefreshing = signal(false);
  private el = inject(ElementRef);
  private doc = inject(DOCUMENT);
  private themeService = inject(ThemeService);
  private platformId = inject(PLATFORM_ID);
  private cooldownInterval: any;

  constructor() {
    // afterNextRender only fires in the browser, after hydration completes.
    // This is the correct Angular 21+ way to run DOM-manipulating code post-SSR.
    afterNextRender(() => {
      this.loadGiscus();
    });

    // Reactively update Giscus iframe theme when ThemeService.currentTheme changes
    effect(() => {
      const theme = this.themeService.currentTheme();
      const giscusTheme = theme === 'dark' ? 'gruvbox_dark' : 'gruvbox_light';
      this.updateGiscusTheme(giscusTheme);
    });
  }

  ngOnDestroy(): void {
    if (this.cooldownInterval) {
      clearInterval(this.cooldownInterval);
    }
  }

  refreshComments(): void {
    if (this.cooldown() > 0) return;

    this.isRefreshing.set(true);
    this.loadGiscus();

    // Smooth transition for the spin icon
    setTimeout(() => this.isRefreshing.set(false), 800);

    // Start anti-spam cooldown
    this.cooldown.set(15); // 15 seconds cooldown

    if (this.cooldownInterval) clearInterval(this.cooldownInterval);

    this.cooldownInterval = setInterval(() => {
      this.cooldown.update((c) => {
        if (c <= 1) {
          clearInterval(this.cooldownInterval);
          return 0;
        }
        return c - 1;
      });
    }, 1000);
  }

  private loadGiscus(): void {
    if (!isPlatformBrowser(this.platformId)) return;

    const container = this.el.nativeElement.querySelector('.giscus-container');
    if (!container) return;

    // Clear existing content to force reload
    container.innerHTML = '';

    // Use native document.createElement — Renderer2 can interfere with
    // script execution during SSR hydration.
    const script = this.doc.createElement('script');
    script.src = 'https://giscus.app/client.js';
    script.setAttribute('data-repo', 'ShadowAmitendu/CommentsForAmitendusLog');
    script.setAttribute('data-repo-id', 'R_kgDOSZr6mg');
    script.setAttribute('data-category', 'General');
    script.setAttribute('data-category-id', 'DIC_kwDOSZr6ms4C8vFO');
    script.setAttribute('data-mapping', 'specific');
    script.setAttribute('data-term', this.slug() || window.location.pathname);
    script.setAttribute('data-strict', '0');
    script.setAttribute('data-reactions-enabled', '1');
    script.setAttribute('data-emit-metadata', '0');
    script.setAttribute('data-input-position', 'top');

    // Dynamic Giscus theme based on active site theme
    const theme = this.themeService.currentTheme();
    const giscusTheme = theme === 'dark' ? 'gruvbox_dark' : 'gruvbox_light';
    script.setAttribute('data-theme', giscusTheme);

    script.setAttribute('data-lang', 'en');
    script.setAttribute('data-loading', 'eager');
    script.setAttribute('crossorigin', 'anonymous');
    script.async = true;

    container.appendChild(script);
  }

  private updateGiscusTheme(theme: string): void {
    if (!isPlatformBrowser(this.platformId)) return;
    const iframe = this.el.nativeElement.querySelector('iframe.giscus-frame') as HTMLIFrameElement;
    if (iframe && iframe.contentWindow) {
      iframe.contentWindow.postMessage(
        {
          giscus: {
            setConfig: {
              theme: theme,
            },
          },
        },
        'https://giscus.app'
      );
    }
  }
}
