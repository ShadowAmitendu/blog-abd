import { Injectable, signal } from '@angular/core';
import { AppwriteService } from './appwrite.service';
import { Models } from 'appwrite';
import { Router } from '@angular/router';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  currentUser = signal<Models.User<Models.Preferences> | null>(null);
  isLoading = signal<boolean>(true);

  constructor(private appwrite: AppwriteService, private router: Router) {
    this.checkSession();
  }

  async checkSession() {
    try {
      this.isLoading.set(true);
      const user = await this.appwrite.account.get();
      this.currentUser.set(user);
    } catch (error) {
      this.currentUser.set(null);
    } finally {
      this.isLoading.set(false);
    }
  }

  async hashPassword(password: string): Promise<string> {
    const msgBuffer = new TextEncoder().encode(password);
    const hashBuffer = await crypto.subtle.digest('SHA-256', msgBuffer);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
  }

  async login(email: string, passwordPlain: string) {
    try {
      const hashedPassword = await this.hashPassword(passwordPlain);
      await this.appwrite.account.createEmailPasswordSession(email, hashedPassword);
      await this.checkSession();
      this.router.navigate(['/dashboard']);
      return true;
    } catch (error: any) {
      if (error.message && error.message.includes('Creation of a session is prohibited when a session is active')) {
        await this.checkSession();
        this.router.navigate(['/dashboard']);
        return true;
      }
      console.error('Login failed', error);
      throw error;
    }
  }

  async logout() {
    try {
      await this.appwrite.account.deleteSession('current');
      this.currentUser.set(null);
      this.router.navigate(['/']);
    } catch (error) {
      console.error('Logout failed', error);
    }
  }

  async updatePassword(newPasswordPlain: string, oldPasswordPlain: string) {
    try {
      const newHashed = await this.hashPassword(newPasswordPlain);
      const oldHashed = await this.hashPassword(oldPasswordPlain);
      await this.appwrite.account.updatePassword(newHashed, oldHashed);
      return true;
    } catch (error) {
      console.error('Password update failed', error);
      throw error;
    }
  }
}
