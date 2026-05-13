import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Meta, Title } from '@angular/platform-browser';
import { AppwriteService } from '../../core/services/appwrite.service';
import { Button } from '../../shared/components/button/button';
import { AuthService } from '../../core/services/auth.service';

/**
 * Guest Author Login/Signup portal with MFA support.
 *
 * Accessible at `/author/:firstname`, this page personalizes the
 * authentication experience for guest authors. It looks up the author
 * by first name from the database to display their avatar and greeting.
 *
 * - **Login mode:** Authenticates existing guest authors via Appwrite.
 * - **Signup mode:** Creates a new Appwrite account for first-time authors.
 * - **MFA:** Supports TOTP / Email / Phone verification after login.
 *
 * On successful authentication, redirects to the guest dashboard.
 */
@Component({
  selector: 'app-guest-author-login',
  imports: [CommonModule, ReactiveFormsModule, RouterLink, Button],
  templateUrl: './guest-author-login.html',
  styleUrl: './guest-author-login.css',
})
export class GuestAuthorLogin implements OnInit {
  isInitialLoading = signal(true);
  isSubmitting = signal(false);
  errorMsg = signal('');
  successMsg = signal('');
  showPassword = signal(false);
  /** MFA state */
  mfaChallengeId = signal<string | null>(null);
  mfaProviderType = signal<'totp' | 'email' | 'phone' | null>(null);
  private fb = inject(FormBuilder);
  /** Reactive login form. */
  loginForm = this.fb.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(8)]],
  });
  /** MFA verification form. */
  mfaForm = this.fb.group({
    otp: ['', [Validators.required, Validators.minLength(6), Validators.maxLength(6)]],
  });
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private meta = inject(Meta);
  private title = inject(Title);
  private appwrite = inject(AppwriteService);

  private auth = inject(AuthService);

  async ngOnInit() {
    this.meta.addTag({ name: 'robots', content: 'noindex, nofollow' });
    this.title.setTitle(`Author Portal — Login`);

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

  /** Handles login submission. */
  async onLogin() {
    if (this.loginForm.invalid) return;

    this.isSubmitting.set(true);
    this.errorMsg.set('');

    const { email, password } = this.loginForm.value;

    try {
      const result = await this.auth.login(email!, password!);
      if (result.requiresMfa) {
        try {
          const res = await this.auth.sendMfaChallenge();
          if (res) {
            const { challengeId, providerType } = res;
            this.mfaChallengeId.set(challengeId);
            this.mfaProviderType.set(providerType);
          }
        } catch (mfaErr: any) {
          this.errorMsg.set(mfaErr.message || 'Failed to initiate MFA challenge.');
        }
        this.isSubmitting.set(false);
        return;
      }
    } catch (err: any) {
      this.errorMsg.set(err.message || 'Invalid credentials. Please try again.');
    } finally {
      this.isSubmitting.set(false);
    }
  }

  /** Handles MFA verification submission. */
  async onMfaSubmit() {
    if (this.mfaForm.invalid) return;

    const challengeId = this.mfaChallengeId();
    if (!challengeId) return;

    this.isSubmitting.set(true);
    this.errorMsg.set('');

    const { otp } = this.mfaForm.value;

    try {
      await this.auth.verifyMfa(challengeId, otp!);
    } catch (err: any) {
      this.errorMsg.set(err.message || 'Invalid verification code. Please try again.');
    } finally {
      this.isSubmitting.set(false);
    }
  }

  /** Cancels MFA and returns to the login form. */
  cancelMfa() {
    this.mfaChallengeId.set(null);
    this.mfaProviderType.set(null);
    this.errorMsg.set('');
    this.mfaForm.reset();
  }
}
