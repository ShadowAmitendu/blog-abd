import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

/**
 * Route guard that ensures only authenticated users can access
 * protected routes. Redirects unauthenticated users to the home page.
 */
export const authGuard: CanActivateFn = async () => {
  const auth = inject(AuthService);
  const router = inject(Router);

  // Use the public API — no reaching into private internals
  const user = await auth.waitForSession();
  return user ? true : router.parseUrl('/');
};
