import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { environment } from '../../../environments/environment';

/**
 * Route guard that ensures only authenticated users can access
 * protected routes. Redirects unauthenticated users to the home page.
 */
export const authGuard: CanActivateFn = async (route, state) => {
  const auth = inject(AuthService);
  const router = inject(Router);

  // Use the public API — no reaching into private internals
  const user = await auth.waitForSession();
  
  if (!user) {
    if (state.url.startsWith('/guest-dashboard')) {
      return router.parseUrl('/author/login');
    }
    return router.parseUrl('/gatekeeper-access-798x');
  }

  const prefs = user.prefs as Record<string, any>;
  const isAdmin = user.$id === environment.userId || prefs?.['isAdmin'] === true || user.labels?.includes('admin');

  if (state.url.startsWith('/dashboard')) {
    return isAdmin ? true : router.parseUrl('/guest-dashboard');
  }

  return true;
};
