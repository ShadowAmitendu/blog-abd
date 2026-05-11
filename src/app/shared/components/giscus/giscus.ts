import { Component, ElementRef, OnInit, inject, Renderer2, signal, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-giscus',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="giscus-wrapper">
      <div class="flex items-center justify-between mb-8">
        <div class="flex items-center gap-3">
          <div class="w-1.5 h-6 bg-amber-400 rounded-full"></div>
          <h3 class="text-2xl font-serif font-bold text-amber-400">Discussion</h3>
        </div>
        
        <button 
          (click)="refreshComments()" 
          [disabled]="cooldown() > 0"
          class="group flex items-center gap-3 px-4 py-2 rounded-xl border border-stone-800 bg-stone-900/40 text-stone-400 transition-all hover:border-amber-400/50 hover:text-amber-400 disabled:opacity-50 disabled:cursor-not-allowed hover:shadow-lg hover:shadow-amber-400/5"
          title="Refresh comments without reloading page"
        >
          <svg 
            xmlns="http://www.w3.org/2000/svg" 
            class="w-4 h-4 transition-transform group-hover:rotate-180 duration-500" 
            [class.animate-spin]="isRefreshing()"
            fill="none" viewBox="0 0 24 24" stroke="currentColor"
          >
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
          </svg>
          <span class="text-[10px] font-bold tracking-[0.2em] uppercase">
            {{ cooldown() > 0 ? 'Ready in ' + cooldown() + 's' : 'Refresh Feed' }}
          </span>
        </button>
      </div>
      
      <div class="giscus-container bg-stone-900/20 rounded-2xl min-h-[300px]"></div>
    </div>
  `,
  styles: [`
    :host {
      display: block;
      width: 100%;
    }
    .giscus-wrapper {
      position: relative;
    }
  `]
})
export class GiscusComponent implements OnInit, OnDestroy {
  private el = inject(ElementRef);
  private renderer = inject(Renderer2);
  
  cooldown = signal(0);
  isRefreshing = signal(false);
  private cooldownInterval: any;

  ngOnInit(): void {
    this.loadGiscus();
  }

  ngOnDestroy(): void {
    if (this.cooldownInterval) {
      clearInterval(this.cooldownInterval);
    }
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
      this.cooldown.update(c => {
        if (c <= 1) {
          clearInterval(this.cooldownInterval);
          return 0;
        }
        return c - 1;
      });
    }, 1000);
  }
}
