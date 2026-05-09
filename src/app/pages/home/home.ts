import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { environment } from '../../../environments/environment';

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
          {{ siteName }}
        </h1>

        <!-- Tagline -->
        <p class="text-base sm:text-lg text-stone-400 leading-relaxed font-inter max-w-lg mx-auto">
          A calm corner for longform notes on design, engineering, and the quiet craft of building digital products.
        </p>

        <!-- CTA -->
        <div class="pt-4">
          <a
            routerLink="/blog"
            class="inline-flex items-center gap-2 rounded-full bg-amber-400 px-8 py-3 text-sm font-bold uppercase tracking-[0.25em] text-stone-950 transition-all duration-300 hover:bg-amber-300 hover:shadow-lg hover:shadow-amber-400/20 font-inter"
          >
            Read the blog
          </a>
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
}
