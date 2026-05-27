import { Component, Input, OnInit, OnDestroy, PLATFORM_ID, inject, signal } from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { Router, NavigationEnd } from '@angular/router';
import { filter } from 'rxjs/operators';
import { Subscription } from 'rxjs';

interface TocHeading {
  id: string;
  text: string;
  level: number;
  top: number;
}

@Component({
  selector: 'app-toc',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="w-full" *ngIf="headings().length > 0">
      <h4 class="text-[10px] font-black uppercase tracking-[0.2em] text-muted-soft mb-5 font-mono">
        Table of Contents
      </h4>
      <ul class="space-y-3 border-l border-hairline relative">
        <!-- Active Indicator Line -->
        <div 
          *ngIf="activeHeadingId()"
          class="absolute left-[-1px] w-[2px] bg-primary transition-all duration-300"
          [style.top.px]="activeIndicatorTop()"
          [style.height.px]="activeIndicatorHeight()"
        ></div>

        <li *ngFor="let heading of headings(); let i = index" #headingItem>
          <a
            [href]="'#' + heading.id"
            (click)="scrollToHeading($event, heading.id)"
            class="block py-0.5 px-4 text-sm transition-all duration-200 font-sans leading-snug"
            [ngClass]="{
              'text-primary font-bold': activeHeadingId() === heading.id,
              'text-muted hover:text-ink': activeHeadingId() !== heading.id,
              'pl-4': heading.level === 2,
              'pl-8 text-xs': heading.level === 3,
              'pl-12 text-[10px]': heading.level > 3
            }"
          >
            {{ heading.text }}
          </a>
        </li>
      </ul>
    </div>
  `
})
export class TocComponent implements OnInit, OnDestroy {
  @Input() contentSelector = '.blog-content';
  
  headings = signal<TocHeading[]>([]);
  activeHeadingId = signal<string | null>(null);
  
  // Track active indicator position for smooth animation
  activeIndicatorTop = signal<number>(0);
  activeIndicatorHeight = signal<number>(0);
  
  private platformId = inject(PLATFORM_ID);
  private router = inject(Router);
  private observer: IntersectionObserver | null = null;
  private routerSub: Subscription | null = null;
  
  ngOnInit() {
    if (isPlatformBrowser(this.platformId)) {
      this.routerSub = this.router.events
        .pipe(filter(event => event instanceof NavigationEnd))
        .subscribe(() => {
          setTimeout(() => this.scanAndBuildToc(), 800);
        });
        
      setTimeout(() => this.scanAndBuildToc(), 800);
    }
  }
  
  scanAndBuildToc() {
    this.disconnectObserver();
    const container = document.querySelector(this.contentSelector);
    if (!container) return;
    
    // Ignore h1 as it's the main title
    const elements = container.querySelectorAll('h2, h3');
    const newHeadings: TocHeading[] = [];
    
    elements.forEach((el, index) => {
      if (!el.id) {
        const text = el.textContent || '';
        el.id = text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '') || `heading-${index}`;
      }
      
      newHeadings.push({
        id: el.id,
        text: el.textContent || '',
        level: parseInt(el.tagName.charAt(1), 10),
        top: (el as HTMLElement).offsetTop
      });
    });
    
    this.headings.set(newHeadings);
    
    if (newHeadings.length > 0) {
      setTimeout(() => {
        this.setupObserver(elements);
        this.updateActiveIndicator(newHeadings[0].id);
      }, 100);
    }
  }
  
  setupObserver(elements: NodeListOf<Element>) {
    if (elements.length === 0) return;
    
    this.observer = new IntersectionObserver((entries) => {
      // Find visible entries, sorted by top position
      const visibleEntries = entries.filter(entry => entry.isIntersecting);
      
      if (visibleEntries.length > 0) {
        // Take the first one that appears on screen
        const targetId = visibleEntries[0].target.id;
        this.activeHeadingId.set(targetId);
        this.updateActiveIndicator(targetId);
      }
    }, {
      rootMargin: '-80px 0px -60% 0px', // Trigger near the top of the viewport
      threshold: 0
    });
    
    elements.forEach(el => this.observer!.observe(el));
  }

  updateActiveIndicator(id: string) {
    // Find the link corresponding to this ID to calculate indicator position
    setTimeout(() => {
      const link = document.querySelector(`a[href="#${id}"]`);
      if (link && link.parentElement) {
        const li = link.parentElement as HTMLElement;
        this.activeIndicatorTop.set(li.offsetTop);
        this.activeIndicatorHeight.set(li.offsetHeight);
      }
    });
  }
  
  disconnectObserver() {
    if (this.observer) {
      this.observer.disconnect();
      this.observer = null;
    }
  }
  
  scrollToHeading(event: Event, id: string) {
    event.preventDefault();
    const element = document.getElementById(id);
    if (element) {
      const y = element.getBoundingClientRect().top + window.scrollY - 100;
      window.scrollTo({ top: y, behavior: 'smooth' });
      this.activeHeadingId.set(id);
      this.updateActiveIndicator(id);
      
      history.pushState(null, '', '#' + id);
    }
  }
  
  ngOnDestroy() {
    this.disconnectObserver();
    if (this.routerSub) {
      this.routerSub.unsubscribe();
    }
  }
}
