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

  async login(email: string, password: string) {
    try {
      await this.appwrite.account.createEmailPasswordSession(email, password);
      await this.checkSession();
      this.router.navigate(['/dashboard']);
      return true;
    } catch (error) {
      console.error('Login failed', error);
      throw error;
    }
  }

  async logout() {
    try {
      await this.appwrite.account.deleteSession('current');
      this.currentUser.set(null);
      this.router.navigate(['/login']);
    } catch (error) {
      console.error('Logout failed', error);
    }
  }
}
