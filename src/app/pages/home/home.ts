import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { environment } from '../../../environments/environment';
import { SiteConfigService } from '../../core/services/site-config.service';

@Component({
  selector: 'app-home',
  imports: [RouterLink],
  template: `
    <section class="relative min-h-[75vh] flex items-center justify-center px-6 overflow-hidden">
      <!-- Background glow -->
      <div class="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[500px] bg-amber-500/5 blur-[140px] rounded-full pointer-events-none"></div>

      <div class="relative z-10 text-center space-y-8 max-w-2xl">
        <!-- Site Name -->
        <h1 class="font-serif text-[48px] sm:text-[64px] lg:text-[80px] font-bold text-transparent bg-clip-text bg-gradient-to-br from-stone-100 via-amber-200 to-amber-600 leading-[1.1] tracking-tight">
          {{ config()?.heroTitle || siteName }}
        </h1>

        <!-- Tagline -->
        <p class="text-base sm:text-lg text-stone-400 leading-relaxed font-inter max-w-lg mx-auto whitespace-pre-wrap">
          {{ config()?.heroSubtitle || 'A calm corner for longform notes on design, engineering, and the quiet craft of building digital products.' }}
        </p>

        <!-- CTA -->
        <div class="pt-4 flex flex-col items-center justify-center gap-4 sm:flex-row">
          <a
            routerLink="/blog"
            class="inline-flex items-center gap-2 rounded-full bg-amber-400 px-8 py-3 text-sm font-bold uppercase tracking-[0.25em] text-stone-950 transition-all duration-300 hover:bg-amber-300 hover:shadow-lg hover:shadow-amber-400/20 font-inter"
          >
            Read the blog
          </a>
          
          @if (config()?.availableForWork) {
            <span class="inline-flex items-center gap-2 rounded-full border border-green-500/30 bg-green-500/10 px-6 py-3 text-xs font-bold uppercase tracking-widest text-green-400">
              <span class="w-2 h-2 rounded-full bg-green-400 animate-pulse"></span>
              Available for Work
            </span>
          }
        </div>
      </div>
    </section>
  `,
  styles: `
    :host {
      display: block;
    }
  `,
})
export class Home {
  readonly siteName = environment.siteName;
  private siteConfig = inject(SiteConfigService);
  config = this.siteConfig.config;
}
