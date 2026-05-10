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
    script.setAttribute('data-repo', 'ShadowAmitendu/comments');
    script.setAttribute('data-repo-id', 'R_kgDOM7wZ8A');
    script.setAttribute('data-category', 'Announcements');
    script.setAttribute('data-category-id', 'DIC_kwDOM7wZ8M4Cj12b');
    script.setAttribute('data-mapping', 'pathname');
    script.setAttribute('data-strict', '0');
    script.setAttribute('data-reactions-enabled', '1');
    script.setAttribute('data-emit-metadata', '0');
    script.setAttribute('data-input-position', 'bottom');
    script.setAttribute('data-theme', 'dark');
    script.setAttribute('data-lang', 'en');
    script.setAttribute('crossorigin', 'anonymous');
    script.async = true;

    // Append the script to the giscus container
    const container = this.el.nativeElement.querySelector('.giscus-container');
    this.renderer.appendChild(container, script);
  }
}
