import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter, TitleStrategy } from '@angular/router';

import { routes } from './app.routes';
import { CustomTitleStrategy } from './core/services/custom-title-strategy.service';

/**
 * Root application configuration.
 *
 * Registers the router, global error listeners, and replaces Angular's
 * default `TitleStrategy` with {@link CustomTitleStrategy} so that every
 * page title is automatically suffixed with the site name.
 */
export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes),
    { provide: TitleStrategy, useClass: CustomTitleStrategy },
  ],
};
