import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Meta, Title } from '@angular/platform-browser';
import { AppwriteService } from '../../core/services/appwrite.service';
import { ID } from 'appwrite';
import { Button } from '../../shared/components/button/button';
import { AuthorRepository } from '../../core/services/author-repository.service';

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

  ngOnInit() {
    this.meta.addTag({ name: 'robots', content: 'noindex, nofollow' });
    this.title.setTitle('Author Portal — Register');
  }

  togglePasswordVisibility() {
    this.showPassword.update((v) => !v);
  }

  /** Handles signup submission. */
  async onSignup() {
    if (this.signupForm.invalid) return;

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
      await this.appwrite.account.createEmailPasswordSession({
        email: email!,
        password: password!,
      });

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
      setTimeout(() => {
        this.completeLogin(authorName);
      }, 1500);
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

  /** Completes login and redirects to the guest dashboard. */
  private completeLogin(name: string) {
    const firstName = name.split(' ')[0];
    sessionStorage.setItem('isLoggedIn', 'true');
    sessionStorage.setItem('guestAuthorLoggedIn', 'true');
    sessionStorage.setItem('guestAuthorName', firstName);
    this.router.navigate(['/guest-dashboard']);
  }
}
