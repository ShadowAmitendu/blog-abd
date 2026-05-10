import { Component, ElementRef, OnInit, inject, Renderer2 } from '@angular/core';

@Component({
  selector: 'app-giscus',
  standalone: true,
  template: '<div class="giscus-container"></div>'
})
export class GiscusComponent implements OnInit {
  private el = inject(ElementRef);
  private renderer = inject(Renderer2);

  ngOnInit(): void {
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

    // Append the script to the giscus container
    const container = this.el.nativeElement.querySelector('.giscus-container');
    this.renderer.appendChild(container, script);
  }
}
