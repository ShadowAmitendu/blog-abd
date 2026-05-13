import { Component, ElementRef, inject, OnDestroy, OnInit, Renderer2, signal } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-giscus',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="giscus-wrapper">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div class="flex items-center gap-4">
          <div
            class="flex items-center justify-center w-10 h-10 rounded-xl bg-amber-400/5 border border-amber-400/20 text-amber-400"
          >
            <svg
              class="w-5 h-5"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              viewBox="0 0 24 24"
            >
              <path
                d="M7.5 8.25h9m-9 3H12m-9.75 1.51c0 1.6 1.123 2.994 2.707 3.227 1.129.166 2.27.293 3.423.379.35.026.67.21.865.501L12 21l2.755-4.133a1.14 1.14 0 0 1 .865-.501 48.172 48.172 0 0 0 3.423-.379c1.584-.233 2.707-1.626 2.707-3.228V6.741c0-1.602-1.123-2.995-2.707-3.228A48.394 48.394 0 0 0 12 3c-2.392 0-4.744.175-7.043.513C3.373 3.746 2.25 5.14 2.25 6.741v6.05z"
                stroke-linecap="round"
                stroke-linejoin="round"
              />
            </svg>
          </div>
          <div>
            <h3 class="text-lg font-serif font-bold text-stone-100">Discussion</h3>
            <p class="text-[9px] text-stone-500 uppercase tracking-[0.2em] font-bold">
              Community Thoughts
            </p>
          </div>
        </div>

        <button
          (click)="refreshComments()"
          [disabled]="cooldown() > 0"
          class="group relative overflow-hidden flex items-center gap-2.5 px-4 py-2 rounded-lg border border-stone-800 bg-stone-900/40 text-stone-400 transition-all hover:border-amber-400/40 hover:text-amber-400 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            class="w-3.5 h-3.5 transition-transform group-hover:rotate-180 duration-700"
            [class.animate-spin]="isRefreshing()"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
            />
          </svg>
          <span class="text-[9px] font-bold tracking-[0.15em] uppercase whitespace-nowrap">
            {{ cooldown() > 0 ? 'Wait (' + cooldown() + 's)' : 'Refresh' }}
          </span>
          @if (cooldown() > 0) {
            <div
              class="absolute bottom-0 left-0 h-[1.5px] bg-amber-400/40 transition-all duration-1000 ease-linear"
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
      }
    `,
  ],
})
export class GiscusComponent implements OnInit, OnDestroy {
  cooldown = signal(0);
  isRefreshing = signal(false);
  private el = inject(ElementRef);
  private renderer = inject(Renderer2);
  private cooldownInterval: any;

  ngOnInit(): void {
    this.loadGiscus();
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
    const container = this.el.nativeElement.querySelector('.giscus-container');
    if (!container) return;

    // Clear existing content to force reload
    container.innerHTML = '';

    const script = this.renderer.createElement('script');
    script.src = 'https://giscus.app/client.js';
    script.setAttribute('data-repo', 'ShadowAmitendu/CommentsForAmitendusLog');
    script.setAttribute('data-repo-id', 'R_kgDOSZr6mg');
    script.setAttribute('data-category', 'General');
    script.setAttribute('data-category-id', 'DIC_kwDOSZr6ms4C8vFO');
    script.setAttribute('data-mapping', 'pathname');
    script.setAttribute('data-strict', '0');
    script.setAttribute('data-reactions-enabled', '1');
    script.setAttribute('data-emit-metadata', '0');
    script.setAttribute('data-input-position', 'top');
    script.setAttribute('data-theme', 'gruvbox_dark');
    script.setAttribute('data-lang', 'en');
    script.setAttribute('data-loading', 'lazy');
    script.setAttribute('crossorigin', 'anonymous');
    script.async = true;

    this.renderer.appendChild(container, script);
  }
}
