import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { AuthService } from '../../core/services/auth.service';
import { AuthenticationFactor, Models } from 'appwrite';
import { Meta } from '@angular/platform-browser';
import { Router, RouterLink } from '@angular/router';
import { Button } from '../../shared/components/button/button';

@Component({
  selector: 'app-login',
  imports: [CommonModule, ReactiveFormsModule, Button, RouterLink],
  templateUrl: './login.html',
})
/**
 * Admin login page with email/password authentication and MFA support.
 *
 * Hidden behind an obscure URL (`/gatekeeper-access-798x`) and excluded
 * from search engine indexing via a `noindex` meta tag. On successful
 * login, redirects to the dashboard. If the account has MFA enabled,
 * presents a secondary OTP form for TOTP or email-based verification.
 *
 * Automatically redirects already-authenticated users to `/dashboard`.
 */
export class Login implements OnInit {
  isInitialLoading = signal(true);
  isSubmitting = signal(false);
  errorMsg = signal('');
  mfaChallengeId = signal<string | null>(null);
  mfaProviderType = signal<'totp' | 'email' | 'phone' | null>(null);
  availableFactors = signal<Models.MfaFactors | null>(null);
  showPassword = signal(false);
  protected readonly AuthenticationFactor = AuthenticationFactor;
  private fb = inject(FormBuilder);
  loginForm = this.fb.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', Validators.required],
  });
  mfaForm = this.fb.group({
    otp: ['', [Validators.required, Validators.minLength(6), Validators.maxLength(6)]],
  });
  private auth = inject(AuthService);
  private meta = inject(Meta);
  private router = inject(Router);

  constructor() {
    this.meta.addTag({ name: 'robots', content: 'noindex, nofollow' });
  }

  get hasMultipleFactors(): boolean {
    const factors = this.availableFactors();
    if (!factors) return false;
    let count = 0;
    if (factors.totp) count++;
    if (factors.email) count++;
    if (factors.phone) count++;
    return count > 1;
  }

  async ngOnInit() {
    try {
      const user = await this.auth.waitForSession();
      if (user) {
        this.router.navigate([this.auth.getDashboardUrl(user)]);
      }
    } finally {
      this.isInitialLoading.set(false);
    }
  }

  /** Toggles password field visibility between text and dots. */
  togglePasswordVisibility() {
    this.showPassword.update((v) => !v);
  }

  async onSubmit() {
    if (this.loginForm.invalid) return;

    this.isSubmitting.set(true);
    this.errorMsg.set('');

    const { email, password } = this.loginForm.value;

    try {
      const result = await this.auth.login(email!, password!);
      if (result.requiresMfa) {
        // First list factors to see if user has multiple options
        const factors = await this.auth.listMfaFactors();
        this.availableFactors.set(factors);

        // If they have TOTP, start with that by default
        const preferredFactor = factors.totp
          ? AuthenticationFactor.Totp
          : factors.email
            ? AuthenticationFactor.Email
            : factors.phone
              ? AuthenticationFactor.Phone
              : undefined;

        if (preferredFactor) {
          await this.selectMfaFactor(preferredFactor);
        }
      }
    } catch (err: any) {
      this.errorMsg.set(err.message || 'Failed to login. Please check your credentials.');
    } finally {
      this.isSubmitting.set(false);
    }
  }

  async selectMfaFactor(factor: AuthenticationFactor) {
    this.isSubmitting.set(true);
    this.errorMsg.set('');
    try {
      const res = await this.auth.sendMfaChallenge(factor);
      if (res) {
        this.mfaChallengeId.set(res.challengeId);
        this.mfaProviderType.set(res.providerType);
        this.mfaForm.reset();
      }
    } catch (err: any) {
      this.errorMsg.set(err.message || 'Failed to initiate factor challenge.');
    } finally {
      this.isSubmitting.set(false);
    }
  }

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
      this.errorMsg.set(err.message || 'Invalid authenticator code. Please try again.');
    } finally {
      this.isSubmitting.set(false);
    }
  }

  /** Cancels MFA and goes back to the login form. */
  cancelMfa() {
    this.mfaChallengeId.set(null);
    this.mfaProviderType.set(null);
    this.errorMsg.set('');
    this.mfaForm.reset();
  }
}
