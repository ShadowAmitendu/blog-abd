import { Component, signal, inject } from '@angular/core';
import { RouterOutlet, Router, NavigationEnd } from '@angular/router';
import { filter } from 'rxjs';
import { Header } from './shared/components/header/header';
import { Footer } from './shared/components/footer/footer';

/**
 * Root application component.
 *
 * Renders the global header, footer, and a `<router-outlet>` for page content.
 * Automatically hides the public navigation when the user is on the
 * admin dashboard or the login portal so those pages can manage their
 * own chrome.
 */
@Component({
  selector: 'app-root',
  imports: [RouterOutlet, Header, Footer],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  /** Application title used as a fallback document title. */
  protected readonly title = signal('amitendu blog');
  private router = inject(Router);

  /** Whether to hide the global Header and Footer (e.g. on `/dashboard`). */
  hideNavigation = signal(false);

  constructor() {
    this.router.events.pipe(
      filter(event => event instanceof NavigationEnd)
    ).subscribe((event: any) => {
      const url = event.urlAfterRedirects;
      this.hideNavigation.set(
        url.includes('/dashboard') ||
        url.includes('/gatekeeper-access-798x') ||
        url.includes('/guest-dashboard') ||
        url.includes('/post-editor')
      );
    });
  }
}
