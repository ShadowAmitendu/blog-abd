import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

export const authGuard: CanActivateFn = async (route, state) => {
  const authService = inject(AuthService);
  const router = inject(Router);

  // If already loaded, we can just check the user
  if (!authService.isLoading()) {
      if (authService.currentUser()) {
        return true;
      } else {
        return router.parseUrl('/login');
      }
  }

  // Wait for session check to complete
  try {
    const user = await authService['appwrite'].account.get();
    authService.currentUser.set(user);
    return true;
  } catch {
    authService.currentUser.set(null);
    return router.parseUrl('/login');
  }
};
