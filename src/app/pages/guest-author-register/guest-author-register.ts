import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Meta, Title } from '@angular/platform-browser';
import { AppwriteService } from '../../core/services/appwrite.service';
import { ID } from 'appwrite';
import { Button } from '../../shared/components/button/button';
import { AuthorRepository } from '../../core/services/author-repository.service';
import { AuthService } from '../../core/services/auth.service';

/**
 * Guest Author Registration portal.
 *
 * Accessible at `/author/register`.
 * Creates a new Appwrite account for first-time authors and logs them in.
 *
 * On successful creation, redirects to the guest dashboard.
 */
@Component({
  selector: 'app-guest-author-register',
  imports: [CommonModule, ReactiveFormsModule, RouterLink, Button],
  templateUrl: './guest-author-register.html',
  styleUrl: './guest-author-register.css',
})
export class GuestAuthorRegister implements OnInit {
  isInitialLoading = signal(true);
  isSubmitting = signal(false);
  errorMsg = signal('');
  successMsg = signal('');
  showPassword = signal(false);
  private fb = inject(FormBuilder);
  /** Reactive signup form. */
  signupForm = this.fb.group({
    name: ['', Validators.required],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(8)]],
    confirmPassword: ['', Validators.required],
  });
  private router = inject(Router);
  private meta = inject(Meta);
  private title = inject(Title);
  private appwrite = inject(AppwriteService);
  private authorRepo = inject(AuthorRepository);

  private auth = inject(AuthService);

  async ngOnInit() {
    this.meta.addTag({ name: 'robots', content: 'noindex, nofollow' });
    this.title.setTitle('Author Portal — Register');

    try {
      const user = await this.auth.waitForSession();
      if (user) {
        this.router.navigate([this.auth.getDashboardUrl(user)]);
      }
    } finally {
      this.isInitialLoading.set(false);
    }
  }

  togglePasswordVisibility() {
    this.showPassword.update((v) => !v);
  }

  /** Handles signup submission. */
  async onSignup() {
    if (this.signupForm.invalid) return;

    // Prohibit registration if a session is already active
    const user = await this.auth.waitForSession();
    if (user) {
      this.router.navigate([this.auth.getDashboardUrl(user)]);
      return;
    }

    const { name, email, password, confirmPassword } = this.signupForm.value;

    if (password !== confirmPassword) {
      this.errorMsg.set('Passwords do not match.');
      return;
    }

    this.isSubmitting.set(true);
    this.errorMsg.set('');

    try {
      // Create account via Appwrite
      const createdUser = await this.appwrite.account.create({
        userId: ID.unique(),
        email: email!,
        password: password!,
        name: name!,
      });

      // Auto-login after signup to gain permissions for DB writes
      await this.auth.login(email!, password!);

      const authUserId = createdUser.$id;
      const authorName = createdUser.name || name!;
      const authorEmail = createdUser.email || email!;

      // Sync to public listing for Admin
      await this.authorRepo.syncAccount(authUserId, authorName, authorEmail);

      // Automatically add to the author's table (Admin can verify later)
      await this.authorRepo.create({
        name: authorName,
        userId: authUserId,
        avatar: '',
        tagline: '',
        isVerified: false,
        canPost: false,
      });

      this.successMsg.set('Account created successfully! Redirecting...');
      // Navigation is handled by auth.login() internally now,
      // but we wait a moment for the success message to be seen
    } catch (err: any) {
      if (err.message?.includes('already exists')) {
        this.errorMsg.set('An account with this email already exists. Try logging in instead.');
      } else {
        this.errorMsg.set(err.message || 'Failed to create account. Please try again.');
      }
    } finally {
      this.isSubmitting.set(false);
    }
  }
}
