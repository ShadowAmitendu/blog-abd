import { Injectable, inject } from '@angular/core';
import { DOCUMENT } from '@angular/common';

@Injectable({
  providedIn: 'root'
})
export class SeoService {
  private document = inject(DOCUMENT);

  /**
   * Injects or updates the JSON-LD structured data script tag in the document <head>.
   */
  setJsonLd(schema: any) {
    let script = this.document.querySelector('script[type="application/ld+json"]');
    if (!script) {
      script = this.document.createElement('script');
      script.setAttribute('type', 'application/ld+json');
      this.document.head.appendChild(script);
    }
    script.textContent = JSON.stringify(schema);
  }

  /**
   * Removes the JSON-LD script tag from the document <head>.
   */
  removeJsonLd() {
    const script = this.document.querySelector('script[type="application/ld+json"]');
    if (script) {
      script.remove();
    }
  }
}
