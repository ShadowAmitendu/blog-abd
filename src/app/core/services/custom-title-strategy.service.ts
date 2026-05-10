import { Injectable } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { RouterStateSnapshot, TitleStrategy } from '@angular/router';
import { environment } from '../../../environments/environment';

/**
 * Custom Angular {@link TitleStrategy} that appends the site name
 * to every page title.
 *
 * For a route with `title: 'Blog'`, the resulting document title
 * becomes `"Blog :: Amitendu's Log"` (or whatever `environment.siteName`
 * is set to). Routes without a title fall back to the site name alone.
 */
@Injectable({ providedIn: 'root' })
export class CustomTitleStrategy extends TitleStrategy {
  constructor(private readonly title: Title) {
    super();
  }

  /**
   * Called by the router after each navigation.
   * Builds the final document title from the route data and site name.
   */
  override updateTitle(routerState: RouterStateSnapshot): void {
    const title = this.buildTitle(routerState);
    if (title) {
      this.title.setTitle(`${title} :: ${environment.siteName}`);
    } else {
      this.title.setTitle(environment.siteName);
    }
  }
}
