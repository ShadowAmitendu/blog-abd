import { CommonModule } from '@angular/common';
import { Component, Input, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-page',
  imports: [CommonModule, RouterLink],
  templateUrl: './page.html',
  styleUrl: './page.css',
})
export class Page implements OnInit {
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
  @Input() coverImage?: string = 'https://images.unsplash.com/photo-1550439062-609e1531270e?q=80&w=2000&auto=format&fit=crop';

  titleFontFamily = '';
  linkCopied = signal(false);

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
    navigator.share({
      title: this.title,
      url: window.location.href
    }).catch(() => {});
  }
}
