import { Injectable, signal } from '@angular/core';
import { AppwriteService } from './appwrite.service';
import { Models, AuthenticatorType, AuthenticationFactor } from 'appwrite';
import { Router } from '@angular/router';
import QRCode from 'qrcode';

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

  /** Active MFA factors for the logged in user. */
  readonly mfaFactors = signal<Models.MfaFactors | null>(null);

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
    const isLikelyLoggedIn = localStorage.getItem('isLoggedIn') === 'true';
    if (!isLikelyLoggedIn) {
      this.currentUser.set(null);
      this.mfaFactors.set(null);
      this.isLoading.set(false);
      return;
    }

    try {
      this.isLoading.set(true);
      const user = await this.appwrite.account.get();
      this.currentUser.set(user);
      
      // Load user's active MFA factors (TOTP status, etc.)
      try {
        const factors = await this.appwrite.account.listMFAFactors();
        this.mfaFactors.set(factors);
      } catch (e) {
        console.error('Failed to load MFA factors:', e);
        this.mfaFactors.set(null);
      }
    } catch {
      this.currentUser.set(null);
      this.mfaFactors.set(null);
      localStorage.removeItem('isLoggedIn');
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
      const isLikelyLoggedIn = localStorage.getItem('isLoggedIn') === 'true';
      if (!isLikelyLoggedIn) {
        this.currentUser.set(null);
        this.isLoading.set(false);
        return null;
      }

      // Session check is in flight — try fetching directly
      try {
        const user = await this.appwrite.account.get();
        this.currentUser.set(user);
        return user;
      } catch {
        this.currentUser.set(null);
        localStorage.removeItem('isLoggedIn');
        return null;
      }
    }
    return this.currentUser();
  }

  /**
   * Authenticates the user with email and password.
   * Redirects to /dashboard on success unless MFA is required.
   */
  async login(email: string, passwordPlain: string): Promise<{ success: boolean; requiresMfa?: boolean }> {
    try {
      const hashedPassword = await this.hashPassword(passwordPlain);
      await this.appwrite.account.createEmailPasswordSession(email, hashedPassword);
      localStorage.setItem('isLoggedIn', 'true');
      await this.checkSession();
      this.router.navigate(['/dashboard']);
      return { success: true };
    } catch (error: any) {
      if (error.message?.includes('Creation of a session is prohibited when a session is active')) {
        localStorage.setItem('isLoggedIn', 'true');
        await this.checkSession();
        this.router.navigate(['/dashboard']);
        return { success: true };
      }
      
      // Handle Multi-Factor Authentication requirement
      if (error.type === 'user_more_factors_required' || error.message?.includes('More factors are required')) {
        return { success: false, requiresMfa: true };
      }

      console.error('Login failed:', error);
      throw error;
    }
  }

  /**
   * Initiates an MFA challenge based on the available factors for the user.
   * Prefers TOTP (Authenticator App) if enabled, otherwise falls back to Email.
   */
  async sendMfaChallenge(): Promise<{ challengeId: string; providerType: 'totp' | 'email' | 'phone' }> {
    try {
      const factors = await this.appwrite.account.listMFAFactors();
      
      let factorType: AuthenticationFactor;
      let providerType: 'totp' | 'email' | 'phone';

      if (factors.totp) {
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

      const challenge = await this.appwrite.account.createMfaChallenge(factorType);
      return { challengeId: challenge.$id, providerType };
    } catch (error) {
      console.error('Failed to initiate MFA challenge:', error);
      throw error;
    }
  }

  /**
   * Verifies the MFA challenge and completes login.
   */
  async verifyMfa(challengeId: string, otp: string): Promise<boolean> {
    try {
      await this.appwrite.account.updateMfaChallenge(challengeId, otp);
      localStorage.setItem('isLoggedIn', 'true');
      await this.checkSession();
      this.router.navigate(['/dashboard']);
      return true;
    } catch (error) {
      console.error('MFA verification failed:', error);
      throw error;
    }
  }

  /**
   * Destroys the current session and redirects to home.
   */
  async logout(): Promise<void> {
    try {
      await this.appwrite.account.deleteSession('current');
    } catch (error) {
      console.error('Logout failed:', error);
    } finally {
      this.currentUser.set(null);
      this.mfaFactors.set(null);
      localStorage.removeItem('isLoggedIn');
      this.router.navigate(['/']);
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

  /**
   * Updates the user's name.
   */
  async updateName(name: string): Promise<boolean> {
    try {
      await this.appwrite.account.updateName(name);
      await this.checkSession();
      return true;
    } catch (error) {
      console.error('Name update failed:', error);
      throw error;
    }
  }

  /**
   * Updates the user's email. Requires the current password.
   */
  async updateEmail(email: string, passwordPlain: string): Promise<boolean> {
    try {
      const hashedPassword = await this.hashPassword(passwordPlain);
      await this.appwrite.account.updateEmail(email, hashedPassword);
      await this.checkSession();
      return true;
    } catch (error) {
      console.error('Email update failed:', error);
      throw error;
    }
  }

  /**
   * Enables or disables Multi-factor Authentication for the current user.
   */
  async updateMfa(enable: boolean): Promise<boolean> {
    try {
      await this.appwrite.account.updateMFA(enable);
      await this.checkSession();
      return true;
    } catch (error) {
      console.error('MFA update failed:', error);
      throw error;
    }
  }
  /**
   * Updates the user's phone number. Requires the current password.
   * Phone must be in E.164 format (e.g. +12065550100).
   */
  async updatePhone(phone: string, passwordPlain: string): Promise<boolean> {
    try {
      const hashedPassword = await this.hashPassword(passwordPlain);
      await this.appwrite.account.updatePhone(phone, hashedPassword);
      await this.checkSession();
      return true;
    } catch (error) {
      console.error('Phone update failed:', error);
      throw error;
    }
  }

  /**
   * Generates a TOTP authenticator QR code URI and secret.
   */
  async addAuthenticator() {
    try {
      // Create an authenticator; returns secret and URI (for QR code)
      return await this.appwrite.account.createMfaAuthenticator(AuthenticatorType.Totp);
    } catch (error) {
      console.error('Failed to create authenticator:', error);
      throw error;
    }
  }

  /**
   * Verifies the newly added authenticator with a 6-digit code.
   */
  async verifyAuthenticator(otp: string): Promise<boolean> {
    try {
      await this.appwrite.account.updateMfaAuthenticator(AuthenticatorType.Totp, otp);
      await this.checkSession();
      return true;
    } catch (error) {
      console.error('Failed to verify authenticator:', error);
      throw error;
    }
  }

  /**
   * Deletes/removes the TOTP authenticator app factor.
   */
  async removeAuthenticator(): Promise<boolean> {
    try {
      await this.appwrite.account.deleteMFAAuthenticator(AuthenticatorType.Totp);
      await this.checkSession();
      return true;
    } catch (error) {
      console.error('Failed to remove authenticator:', error);
      throw error;
    }
  }

  /**
   * Generates a QR code data URL using the browser-native qrcode library.
   */
  async getAuthenticatorQr(uri: string): Promise<string> {
    return QRCode.toDataURL(uri, { width: 400, margin: 2 });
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
