import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { Button } from '../../shared/components/button/button';

@Component({
  selector: 'app-verify-email',
  imports: [CommonModule, RouterLink, Button],
  template: `
    <div class="min-h-screen bg-stone-950 flex items-center justify-center p-6">
      <div
        class="max-w-md w-full bg-stone-900 border border-stone-800 rounded-3xl p-8 shadow-2xl text-center"
      >
        @if (isLoading()) {
          <div class="flex flex-col items-center">
            <div
              class="w-12 h-12 border-4 border-stone-800 border-t-amber-400 rounded-full animate-spin mb-6"
            ></div>
            <h2 class="text-xl font-serif text-stone-100 font-bold mb-2">
              Verifying your email...
            </h2>
            <p class="text-stone-400 text-sm">Please wait while we confirm your identity.</p>
          </div>
        } @else {
          <div class="mb-6">
            @if (isSuccess()) {
              <div
                class="w-16 h-16 bg-green-500/10 border border-green-500/30 rounded-full flex items-center justify-center mx-auto mb-6 text-green-400"
              >
                <svg
                  class="w-8 h-8"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2.5"
                  viewBox="0 0 24 24"
                >
                  <path d="M4.5 12.75l6 6 9-13.5" stroke-linecap="round" stroke-linejoin="round" />
                </svg>
              </div>
              <h2 class="text-2xl font-serif text-stone-100 font-bold mb-2">
                Verification Successful!
              </h2>
              <p class="text-stone-400 text-sm mb-8">
                Your email has been verified. You can now access all author features.
              </p>
            } @else {
              <div
                class="w-16 h-16 bg-red-500/10 border border-red-500/30 rounded-full flex items-center justify-center mx-auto mb-6 text-red-400"
              >
                <svg
                  class="w-8 h-8"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2.5"
                  viewBox="0 0 24 24"
                >
                  <path d="M6 18L18 6M6 6l12 12" stroke-linecap="round" stroke-linejoin="round" />
                </svg>
              </div>
              <h2 class="text-2xl font-serif text-stone-100 font-bold mb-2">Verification Failed</h2>
              <p class="text-stone-400 text-sm mb-8">
                {{ errorMessage() || 'The verification link may have expired or is invalid.' }}
              </p>
            }
          </div>

          <div class="space-y-3">
            <app-button routerLink="/guest-dashboard" variant="primary" customClass="w-full">
              Go to Dashboard
            </app-button>
            <a
              routerLink="/"
              class="block text-xs text-stone-500 hover:text-stone-300 font-bold uppercase tracking-widest transition-colors"
            >
              Back to Home
            </a>
          </div>
        }
      </div>
    </div>
  `,
})
export class VerifyEmail implements OnInit {
  isLoading = signal(true);
  isSuccess = signal(false);
  errorMessage = signal('');

  private route = inject(ActivatedRoute);
  private auth = inject(AuthService);

  async ngOnInit() {
    const userId = this.route.snapshot.queryParamMap.get('userId');
    const secret = this.route.snapshot.queryParamMap.get('secret');

    if (!userId || !secret) {
      this.isLoading.set(false);
      this.isSuccess.set(false);
      this.errorMessage.set('Invalid verification link parameters.');
      return;
    }

    try {
      await this.auth.confirmVerification(userId, secret);
      this.isSuccess.set(true);
    } catch (e: any) {
      this.isSuccess.set(false);
      this.errorMessage.set(e.message || 'Verification failed.');
    } finally {
      this.isLoading.set(false);
    }
  }
}
