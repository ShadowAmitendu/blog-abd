import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-not-found',
  imports: [RouterLink],
  template: `
    <section class="relative min-h-[70vh] flex items-center justify-center px-6">
      <!-- Background glow -->
      <div
        class="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[400px] bg-amber-500/5 blur-[120px] rounded-full pointer-events-none"
      ></div>

      <div class="relative z-10 text-center space-y-8 max-w-lg">
        <!-- Large 404 number -->
        <p
          class="font-serif text-[120px] sm:text-[160px] lg:text-[200px] font-bold leading-none text-transparent bg-clip-text bg-gradient-to-br from-stone-700 via-stone-600 to-stone-800 select-none"
        >
          404
        </p>

        <!-- Message -->
        <div class="space-y-3 -mt-4">
          <h1 class="font-serif text-2xl sm:text-3xl font-semibold text-stone-200">
            Page not found
          </h1>
          <p class="text-sm sm:text-base text-stone-400 leading-relaxed font-inter">
            The page you're looking for doesn't exist or has been moved.
          </p>
        </div>

        <!-- Actions -->
        <div class="flex flex-wrap items-center justify-center gap-4 pt-4">
          <a
            routerLink="/"
            class="inline-flex items-center gap-2 rounded-full bg-amber-400 px-6 py-2.5 text-sm font-bold uppercase tracking-[0.2em] text-stone-950 transition-all duration-300 hover:bg-amber-300 hover:shadow-lg hover:shadow-amber-400/20 font-inter"
          >
            Home
          </a>
          <a
            routerLink="/blog"
            class="inline-flex items-center gap-2 rounded-full border border-stone-700 px-6 py-2.5 text-sm font-bold uppercase tracking-[0.2em] text-stone-300 transition-all duration-300 hover:border-amber-400/60 hover:text-stone-100 font-inter"
          >
            Blog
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
/**
 * 404 — Page Not Found.
 *
 * Displayed by the wildcard route when no other route matches.
 * Renders a large typographic "404" with links back to the home
 * page and blog index.
 */
export class NotFound {}
