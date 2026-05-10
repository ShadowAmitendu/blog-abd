import { Component, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CommonModule } from '@angular/common';
import { environment } from '../../../environments/environment';
import { SiteConfigService } from '../../core/services/site-config.service';
import { BlogFacade } from '../../core/services/blog-facade.service';
import { IBlogPost } from '../../core/models/blog-post.interface';

@Component({
  selector: 'app-home',
  imports: [RouterLink, CommonModule],
  template: `
    <!-- ========== HERO ========== -->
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

    <!-- ========== RECENT POSTS ========== -->
    @if (recentPosts().length > 0) {
      <section class="relative px-6 lg:px-8 pb-24">
        <!-- Subtle divider -->
        <div class="max-w-5xl mx-auto mb-16">
          <div class="h-px bg-gradient-to-r from-transparent via-stone-800 to-transparent"></div>
        </div>

        <div class="max-w-5xl mx-auto">
          <div class="flex items-end justify-between mb-10">
            <div>
              <p class="text-[10px] text-stone-600 font-bold uppercase tracking-[0.3em] mb-2">Latest</p>
              <h2 class="text-3xl sm:text-4xl font-serif font-bold text-stone-100">Recent Writing</h2>
            </div>
            <a routerLink="/blog" class="text-xs font-bold uppercase tracking-widest text-amber-400 hover:text-amber-300 transition hidden sm:block">
              View All →
            </a>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            @for (post of recentPosts(); track post.$id) {
              <a [routerLink]="['/blog', post.slug]"
                 class="group block bg-stone-900/30 border border-stone-800/50 rounded-2xl overflow-hidden hover:border-stone-700/80 transition-all duration-300 hover:shadow-xl hover:shadow-black/20 hover:-translate-y-1">
                <!-- Cover Image -->
                @if (post.coverImage) {
                  <div class="relative h-48 overflow-hidden">
                    <img [src]="post.coverImage" [alt]="post.title" class="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" />
                    <div class="absolute inset-0 bg-gradient-to-t from-stone-950/80 to-transparent"></div>
                    <span class="absolute bottom-3 left-3 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest border {{ post.tagClass }}">
                      {{ post.tag }}
                    </span>
                  </div>
                }
                <!-- Content -->
                <div class="p-5 space-y-3">
                  <h3 class="text-lg font-serif font-bold text-stone-200 group-hover:text-amber-400 transition-colors leading-snug line-clamp-2">
                    {{ post.title }}
                  </h3>
                  <p class="text-sm text-stone-500 line-clamp-2 leading-relaxed">{{ post.excerpt }}</p>
                  <div class="flex items-center gap-3 pt-1">
                    <span class="text-[10px] text-stone-600 font-bold uppercase tracking-widest">{{ post.date }}</span>
                    <span class="text-stone-800">·</span>
                    <span class="text-[10px] text-stone-600 font-bold uppercase tracking-widest">{{ post.readTime }}</span>
                  </div>
                </div>
              </a>
            }
          </div>

          <div class="mt-10 text-center sm:hidden">
            <a routerLink="/blog" class="inline-flex items-center gap-2 text-sm font-bold uppercase tracking-widest text-amber-400 hover:text-amber-300 transition">
              View All Posts →
            </a>
          </div>
        </div>
      </section>
    }
  `,
  styles: `
    :host {
      display: block;
    }
  `,
})
/**
 * Landing page component.
 *
 * Displays a full-height hero section with the site title, tagline,
 * an "Available for Work" badge (configurable via the admin dashboard),
 * and a grid of the three most recent blog posts as article cards.
 *
 * Data is pulled from {@link SiteConfigService} for dynamic hero content
 * and {@link BlogFacade} for the latest posts.
 */
export class Home implements OnInit {
  readonly siteName = environment.siteName;
  private siteConfig = inject(SiteConfigService);
  private blogService = inject(BlogFacade);
  config = this.siteConfig.config;
  recentPosts = signal<IBlogPost[]>([]);

  async ngOnInit() {
    const allPosts = await this.blogService.getPosts();
    const publishedPosts = allPosts.filter((p) => p.isPublished !== false);
    this.recentPosts.set(publishedPosts.slice(0, 3));
  }
}
