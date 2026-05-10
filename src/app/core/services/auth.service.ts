import { Injectable, signal } from '@angular/core';
import { AppwriteService } from './appwrite.service';
import { Models } from 'appwrite';
import { Router } from '@angular/router';

/**
 * Manages user authentication state via Appwrite.
 *
 * Exposes reactive signals for the current user and loading state,
 * plus methods for login, logout, password updates, and session checks.
 */
@Injectable({
  providedIn: 'root'
})
export class AuthService {
  /** The currently authenticated user, or null if logged out. */
  readonly currentUser = signal<Models.User<Models.Preferences> | null>(null);

  /** True while the initial session check is in progress. */
  readonly isLoading = signal<boolean>(true);

  constructor(
    private readonly appwrite: AppwriteService,
    private readonly router: Router
  ) {
    this.checkSession();
  }

  /**
   * Checks if there is an active session and sets the user accordingly.
   * Called automatically on construction and can be called manually.
   */
  async checkSession(): Promise<void> {
    try {
      this.isLoading.set(true);
      const user = await this.appwrite.account.get();
      this.currentUser.set(user);
    } catch {
      this.currentUser.set(null);
    } finally {
      this.isLoading.set(false);
    }
  }

  /**
   * Waits for any in-flight session check to complete, then returns
   * the current user.
   *
   * Used by the auth guard to avoid reaching into private internals.
   */
  async waitForSession(): Promise<Models.User<Models.Preferences> | null> {
    if (this.isLoading()) {
      // Session check is in flight — try fetching directly
      try {
        const user = await this.appwrite.account.get();
        this.currentUser.set(user);
        return user;
      } catch {
        this.currentUser.set(null);
        return null;
      }
    }
    return this.currentUser();
  }

  /**
   * Authenticates the user with email and password.
   * Redirects to /dashboard on success.
   */
  async login(email: string, passwordPlain: string): Promise<boolean> {
    try {
      const hashedPassword = await this.hashPassword(passwordPlain);
      await this.appwrite.account.createEmailPasswordSession(email, hashedPassword);
      await this.checkSession();
      this.router.navigate(['/dashboard']);
      return true;
    } catch (error: any) {
      if (error.message?.includes('Creation of a session is prohibited when a session is active')) {
        await this.checkSession();
        this.router.navigate(['/dashboard']);
        return true;
      }
      console.error('Login failed:', error);
      throw error;
    }
  }

  /**
   * Destroys the current session and redirects to home.
   */
  async logout(): Promise<void> {
    try {
      await this.appwrite.account.deleteSession('current');
      this.currentUser.set(null);
      this.router.navigate(['/']);
    } catch (error) {
      console.error('Logout failed:', error);
    }
  }

  /**
   * Updates the user's password.
   */
  async updatePassword(newPasswordPlain: string, oldPasswordPlain: string): Promise<boolean> {
    try {
      const newHashed = await this.hashPassword(newPasswordPlain);
      const oldHashed = await this.hashPassword(oldPasswordPlain);
      await this.appwrite.account.updatePassword(newHashed, oldHashed);
      return true;
    } catch (error) {
      console.error('Password update failed:', error);
      throw error;
    }
  }

  // ─── Private Helpers ──────────────────────────────────────────

  /**
   * Hashes a plaintext password using SHA-256.
   */
  private async hashPassword(password: string): Promise<string> {
    const msgBuffer = new TextEncoder().encode(password);
    const hashBuffer = await crypto.subtle.digest('SHA-256', msgBuffer);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
  }
}
