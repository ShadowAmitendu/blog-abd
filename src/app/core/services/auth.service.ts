import { Injectable, signal, inject, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { AppwriteService } from './appwrite.service';
import { AuthenticationFactor, AuthenticatorType, Models } from 'appwrite';
import { Router } from '@angular/router';
import { ToastService } from './toast.service';

/**
 * Manages user authentication state via Appwrite.
 *
 * Exposes reactive signals for the current user and loading state,
 * plus methods for login, logout, password updates, and session checks.
 *
 * Passwords are sent as plaintext over HTTPS — Appwrite handles
 * secure Argon2 hashing on the server side.
 */
@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private platformId = inject(PLATFORM_ID);
  
  /** The currently authenticated user, or null if logged out. */
  readonly currentUser = signal<Models.User<Models.Preferences> | null>(null);

  /** Active MFA factors for the logged-in user. */
  readonly mfaFactors = signal<Models.MfaFactors | null>(null);

  /** True while the initial session check is in progress. */
  readonly isLoading = signal<boolean>(true);
  private sessionCheckPromise: Promise<Models.User<Models.Preferences> | null> | null = null;

  constructor(
    private readonly appwrite: AppwriteService,
    private readonly router: Router,
    private readonly toast: ToastService,
  ) {
    if (this.hasSessionHint()) {
      this.checkSession(true);
    } else {
      this.isLoading.set(false);
    }
  }

  /**
   * Checks if there is an active session and sets the user accordingly.
   * Called automatically on construction and can be called manually.
   */
  async checkSession(force = false): Promise<Models.User<Models.Preferences> | null> {
    if (this.sessionCheckPromise) return this.sessionCheckPromise;

    if (!force && !this.hasSessionHint()) {
      this.currentUser.set(null);
      this.mfaFactors.set(null);
      this.isLoading.set(false);
      return null;
    }

    this.sessionCheckPromise = (async () => {
      try {
        this.isLoading.set(true);
        const user = await this.appwrite.account.get();
        this.currentUser.set(user);
        if (isPlatformBrowser(this.platformId)) {
          sessionStorage.setItem('isLoggedIn', 'true');
        }

        // Load user's active MFA factors (TOTP status, etc.)
        try {
          const factors = await this.appwrite.account.listMFAFactors();
          this.mfaFactors.set(factors);
        } catch (e) {
          this.mfaFactors.set(null);
        }
        return user;
      } catch {
        this.currentUser.set(null);
        this.mfaFactors.set(null);
        if (isPlatformBrowser(this.platformId)) {
          sessionStorage.clear();
        }
        return null;
      } finally {
        this.isLoading.set(false);
        this.sessionCheckPromise = null;
      }
    })();

    return this.sessionCheckPromise;
  }

  /**
   * Returns the appropriate dashboard URL based on user roles/labels.
   */
  getDashboardUrl(user: Models.User<Models.Preferences> | null): string {
    if (!user) return '/';
    return user.labels?.includes('admin') ? '/dashboard' : '/guest-dashboard';
  }

  /**
   * Waits for any in-flight session check to complete, then returns
   * the current user.
   *
   * Used by the auth guard to avoid reaching into private internals.
   */
  async waitForSession(): Promise<Models.User<Models.Preferences> | null> {
    if (this.sessionCheckPromise) {
      return this.sessionCheckPromise;
    }
    if (!this.currentUser()) {
      return await this.checkSession();
    }
    return this.currentUser();
  }

  /**
   * Authenticates the user with email and password.
   * Redirects to the appropriate dashboard on success unless MFA is required.
   */
  async login(
    email: string,
    password: string,
  ): Promise<{ success: boolean; requiresMfa?: boolean }> {
    try {
      await this.appwrite.account.createEmailPasswordSession({ email, password });
      if (isPlatformBrowser(this.platformId)) {
        sessionStorage.setItem('isLoggedIn', 'true');
      }
      await this.checkSession();

      const user = this.currentUser();
      this.router.navigate([this.getDashboardUrl(user)]);
      return { success: true };
    } catch (error: any) {
      if (error.message?.includes('Creation of a session is prohibited when a session is active')) {
        if (isPlatformBrowser(this.platformId)) {
          sessionStorage.setItem('isLoggedIn', 'true');
        }
        await this.checkSession();
        this.router.navigate([this.getDashboardUrl(this.currentUser())]);
        return { success: true };
      }

      // Handle Multi-Factor Authentication requirement
      if (
        error.type === 'user_more_factors_required' ||
        error.message?.includes('More factors are required')
      ) {
        return { success: false, requiresMfa: true };
      }

      this.toast.error(error.message || 'Login failed');
      return { success: false };
    }
  }

  /**
   * Lists all available MFA factors for the user.
   */
  async listMfaFactors(): Promise<Models.MfaFactors> {
    try {
      return await this.appwrite.account.listMFAFactors();
    } catch (error: any) {
      return { totp: false, email: false, phone: false, recoveryCode: false };
    }
  }

  /**
   * Initiates an MFA challenge based on the available factors for the user.
   * If a specific factor is provided, it will be used.
   * Otherwise, it prefers TOTP (Authenticator App) if enabled, falling back to Email.
   */
  async sendMfaChallenge(factor?: AuthenticationFactor): Promise<{
    challengeId: string;
    providerType: 'totp' | 'email' | 'phone';
  } | null> {
    try {
      const factors = await this.appwrite.account.listMFAFactors();

      let factorType: AuthenticationFactor;
      let providerType: 'totp' | 'email' | 'phone';

      if (factor) {
        factorType = factor;
        providerType =
          factor === AuthenticationFactor.Totp
            ? 'totp'
            : factor === AuthenticationFactor.Email
              ? 'email'
              : 'phone';
      } else if (factors.totp) {
        factorType = AuthenticationFactor.Totp;
        providerType = 'totp';
      } else if (factors.email) {
        factorType = AuthenticationFactor.Email;
        providerType = 'email';
      } else if (factors.phone) {
        factorType = AuthenticationFactor.Phone;
        providerType = 'phone';
      } else {
        throw new Error('No valid MFA factors found for this account.');
      }

      const challenge = await this.appwrite.account.createMFAChallenge({ factor: factorType });
      return { challengeId: challenge.$id, providerType };
    } catch (error: any) {
      // If it's a 401, it might be expected during MFA flow
      if (error.code !== 401) {
        this.toast.error(error.message || 'Failed to initiate MFA challenge');
      }
      return null;
    }
  }

  /**
   * Retrieves the user's MFA recovery codes.
   */
  async getRecoveryCodes(): Promise<string[]> {
    try {
      const response = await this.appwrite.account.getMFARecoveryCodes();
      return response.recoveryCodes;
    } catch (error: any) {
      this.toast.error(error.message || 'Failed to fetch recovery codes');
      return [];
    }
  }

  /**
   * Regenerates MFA recovery codes.
   */
  async regenerateRecoveryCodes(): Promise<string[]> {
    try {
      const response = await this.appwrite.account.updateMFARecoveryCodes();
      this.toast.success('Recovery codes regenerated');
      return response.recoveryCodes;
    } catch (error: any) {
      this.toast.error(error.message || 'Failed to regenerate recovery codes');
      return [];
    }
  }

  /**
   * Verifies the MFA challenge and completes login.
   */
  async verifyMfa(challengeId: string, otp: string): Promise<boolean> {
    try {
      await this.appwrite.account.updateMFAChallenge({ challengeId, otp });
      if (isPlatformBrowser(this.platformId)) {
        sessionStorage.setItem('isLoggedIn', 'true');
      }
      await this.checkSession();
      this.router.navigate([this.getDashboardUrl(this.currentUser())]);
      return true;
    } catch (error: any) {
      this.toast.error(error.message || 'MFA verification failed');
      return false;
    }
  }

  /**
   * Destroys the current session and redirects to home.
   */
  async logout(): Promise<void> {
    try {
      await this.appwrite.account.deleteSession({ sessionId: 'current' });
    } catch (error) {
      // Silence expected errors
    } finally {
      this.currentUser.set(null);
      this.mfaFactors.set(null);
      if (isPlatformBrowser(this.platformId)) {
        sessionStorage.clear(); // Clear all auth-related items
      }
      this.router.navigate(['/']);
    }
  }

  /**
   * Updates the user's password.
   */
  async updatePassword(newPassword: string, oldPassword: string): Promise<boolean> {
    try {
      await this.appwrite.account.updatePassword({ password: newPassword, oldPassword });
      this.toast.success('Password updated successfully');
      return true;
    } catch (error: any) {
      this.toast.error(error.message || 'Password update failed');
      return false;
    }
  }

  /**
   * Updates the user's name.
   */
  async updateName(name: string): Promise<boolean> {
    try {
      await this.appwrite.account.updateName({ name });
      await this.checkSession();
      this.toast.success('Name updated successfully');
      return true;
    } catch (error: any) {
      this.toast.error(error.message || 'Name update failed');
      return false;
    }
  }

  /**
   * Updates the user's email. Requires the current password for verification.
   */
  async updateEmail(email: string, password: string): Promise<boolean> {
    try {
      await this.appwrite.account.updateEmail({ email, password });
      await this.checkSession();
      this.toast.success('Email updated successfully');
      return true;
    } catch (error: any) {
      this.toast.error(error.message || 'Email update failed');
      return false;
    }
  }

  /**
   * Sends a verification email to the user.
   */
  async createVerification(): Promise<boolean> {
    try {
      const url = window.location.origin + '/author/verify';
      await this.appwrite.account.createVerification({ url });
      this.toast.success('Verification email sent');
      return true;
    } catch (error: any) {
      this.toast.error(error.message || 'Verification failed');
      return false;
    }
  }

  /**
   * Completes the email verification process using the token from the URL.
   */
  async confirmVerification(userId: string, secret: string): Promise<boolean> {
    try {
      await this.appwrite.account.updateVerification({ userId, secret });
      await this.checkSession();
      this.toast.success('Email verified successfully');
      return true;
    } catch (error: any) {
      this.toast.error(error.message || 'Verification confirmation failed');
      return false;
    }
  }

  /**
   * Enables or disables Multi-factor Authentication for the current user.
   */
  async updateMfa(enable: boolean): Promise<boolean> {
    try {
      await this.appwrite.account.updateMFA({ mfa: enable });
      await this.checkSession();
      this.toast.success(`MFA ${enable ? 'enabled' : 'disabled'} successfully`);
      return true;
    } catch (error: any) {
      this.toast.error(error.message || 'MFA update failed');
      return false;
    }
  }

  /**
   * Updates the user's phone number. Requires the current password.
   * Phone must be in E.164 format (e.g. +12065550100).
   */
  async updatePhone(phone: string, password: string): Promise<boolean> {
    try {
      await this.appwrite.account.updatePhone({ phone, password });
      await this.checkSession();
      return true;
    } catch (error: any) {
      this.toast.error(error.message || 'Phone update failed');
      return false;
    }
  }

  /**
   * Generates a TOTP authenticator QR code URI and secret.
   */
  async addAuthenticator(): Promise<Models.MfaType | null> {
    try {
      // Create an authenticator; returns secret and URI (for QR code)
      return await this.appwrite.account.createMFAAuthenticator({ type: AuthenticatorType.Totp });
    } catch (error: any) {
      this.toast.error(error.message || 'Failed to create authenticator');
      return null as any;
    }
  }

  /**
   * Verifies the newly added authenticator with a 6-digit code.
   */
  async verifyAuthenticator(otp: string): Promise<boolean> {
    try {
      await this.appwrite.account.updateMFAAuthenticator({ type: AuthenticatorType.Totp, otp });
      await this.checkSession();
      return true;
    } catch (error: any) {
      this.toast.error(error.message || 'Authenticator verification failed');
      return false;
    }
  }

  /**
   * Deletes/removes the TOTP authenticator app factor.
   */
  async removeAuthenticator(): Promise<boolean> {
    try {
      await this.appwrite.account.deleteMFAAuthenticator({ type: AuthenticatorType.Totp });
      await this.checkSession();
      return true;
    } catch (error: any) {
      this.toast.error(error.message || 'Failed to remove authenticator');
      return false;
    }
  }

  /**
   * Returns all active sessions for the current user.
   */
  async listSessions(): Promise<Models.Session[]> {
    try {
      const result = await this.appwrite.account.listSessions();
      return result.sessions;
    } catch (error: any) {
      this.toast.error(error.message || 'Failed to list sessions');
      return [];
    }
  }

  /**
   * Deletes a specific session by its ID.
   * Use 'current' to delete the current session (logout).
   */
  async deleteSession(sessionId: string): Promise<void> {
    try {
      await this.appwrite.account.deleteSession({ sessionId });
    } catch (error: any) {
      this.toast.error(error.message || 'Failed to delete session');
    }
  }

  /**
   * Generates a QR code data URL using the browser-native qrcode library.
   * Uses dynamic import to keep the large qrcode library out of the main bundle.
   */
  async getAuthenticatorQr(uri: string): Promise<string> {
    const QRCode = (await import('qrcode')).default;
    return QRCode.toDataURL(uri, { width: 400, margin: 2 });
  }

  private hasSessionHint(): boolean {
    if (!isPlatformBrowser(this.platformId)) return false;
    return sessionStorage.getItem('isLoggedIn') === 'true';
  }
}
