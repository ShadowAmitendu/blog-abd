import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Meta, Title } from '@angular/platform-browser';
import { AppwriteService } from '../../core/services/appwrite.service';
import { AuthenticationFactor } from 'appwrite';
import { Button } from '../../shared/components/button/button';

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

  async ngOnInit() {
    this.meta.addTag({ name: 'robots', content: 'noindex, nofollow' });
    this.title.setTitle(`Author Portal — Login`);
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
      await this.appwrite.account.createEmailPasswordSession({
        email: email!,
        password: password!,
      });
      this.completeLogin();
    } catch (err: any) {
      if (err.message?.includes('Creation of a session is prohibited when a session is active')) {
        this.completeLogin();
        return;
      }

      // Handle MFA requirement
      if (
        err.type === 'user_more_factors_required' ||
        err.message?.includes('More factors are required')
      ) {
        try {
          const { challengeId, providerType } = await this.initiateMfaChallenge();
          this.mfaChallengeId.set(challengeId);
          this.mfaProviderType.set(providerType);
        } catch (mfaErr: any) {
          this.errorMsg.set(mfaErr.message || 'Failed to initiate MFA challenge.');
        }
        this.isSubmitting.set(false);
        return;
      }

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
      await this.appwrite.account.updateMFAChallenge({ challengeId, otp: otp! });
      this.completeLogin();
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

  /** Completes login and redirects to the guest dashboard. */
  private completeLogin() {
    sessionStorage.setItem('isLoggedIn', 'true');
    sessionStorage.setItem('guestAuthorLoggedIn', 'true');
    this.router.navigate(['/guest-dashboard']);
  }

  /** Initiates an MFA challenge, preferring TOTP > Email > Phone. */
  private async initiateMfaChallenge(): Promise<{
    challengeId: string;
    providerType: 'totp' | 'email' | 'phone';
  }> {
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

    const challenge = await this.appwrite.account.createMFAChallenge({ factor: factorType });
    return { challengeId: challenge.$id, providerType };
  }
}
