import { Component, inject, Input, OnInit, signal } from '@angular/core';
import { CommonModule, NgOptimizedImage } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Models } from 'appwrite';
import { AuthService } from '../../../core/services/auth.service';
import { FormField } from '../form-field/form-field';

@Component({
  selector: 'app-security-settings',
  imports: [CommonModule, ReactiveFormsModule, FormField, NgOptimizedImage],
  templateUrl: './security-settings.html',
})
export class SecuritySettings implements OnInit {
  @Input() allowMfa = true;
  auth = inject(AuthService);
  isSaving = signal(false);
  pwdUpdateMessage = signal<{ type: 'success' | 'error'; text: string } | null>(null);
  // Authenticator Setup
  authQrCode = signal<string | null>(null);
  authSecret = signal<string | null>(null);
  authSetupMessage = signal<{ type: 'success' | 'error'; text: string } | null>(null);
  // Authenticator Removal
  showRemoveAuthForm = signal(false);
  mfaMessage = signal<{ type: 'success' | 'error'; text: string } | null>(null);
  // Active Sessions
  sessions = signal<Models.Session[]>([]);
  isSessionsLoading = signal(false);
  sessionMessage = signal<{ type: 'success' | 'error'; text: string } | null>(null);
  sessionToDelete = signal<Models.Session | null>(null);
  isDeleteSessionModalOpen = signal(false);

  // Recovery Codes
  recoveryCodes = signal<string[]>([]);
  showRecoveryCodes = signal(false);
  isRecoveryLoading = signal(false);
  private fb = inject(FormBuilder);
  // Password Update Form
  passwordForm = this.fb.group({
    oldPassword: ['', Validators.required],
    newPassword: ['', [Validators.required, Validators.minLength(8)]],
  });
  authForm = this.fb.group({
    otp: ['', [Validators.required, Validators.minLength(6), Validators.maxLength(6)]],
  });
  removeAuthForm = this.fb.group({
    otp: ['', [Validators.required, Validators.minLength(6), Validators.maxLength(6)]],
  });

  async ngOnInit() {
    await this.loadSessions();
  }

  async setupAuthenticator() {
    if (!this.allowMfa) return;
    this.isSaving.set(true);
    this.authSetupMessage.set(null);
    try {
      const response = await this.auth.addAuthenticator();
      if (!response) return;
      this.authSecret.set(response.secret);
      const qrDataUrl = await this.auth.getAuthenticatorQr(response.uri);
      this.authQrCode.set(qrDataUrl);
    } catch (error: any) {
      this.authSetupMessage.set({
        type: 'error',
        text: error.message || 'Failed to initiate authenticator setup.',
      });
    } finally {
      this.isSaving.set(false);
    }
  }

  async verifyAuthenticator() {
    if (!this.allowMfa) return;
    if (this.authForm.invalid) return;
    this.isSaving.set(true);
    this.authSetupMessage.set(null);
    try {
      await this.auth.verifyAuthenticator(this.authForm.value.otp!);
      this.authSetupMessage.set({ type: 'success', text: 'Authenticator verified successfully!' });
      this.authQrCode.set(null);
      this.authSecret.set(null);
      this.authForm.reset();
    } catch (error: any) {
      this.authSetupMessage.set({ type: 'error', text: error.message || 'Invalid code.' });
    } finally {
      this.isSaving.set(false);
    }
  }

  cancelAuthenticatorSetup() {
    if (!this.allowMfa) return;
    this.authQrCode.set(null);
    this.authSecret.set(null);
    this.authSetupMessage.set(null);
    this.authForm.reset();
  }

  startRemoveAuthenticator() {
    if (!this.allowMfa) return;
    this.showRemoveAuthForm.set(true);
    this.authSetupMessage.set(null);
    this.removeAuthForm.reset();
  }

  cancelRemoveAuthenticator() {
    if (!this.allowMfa) return;
    this.showRemoveAuthForm.set(false);
    this.authSetupMessage.set(null);
    this.removeAuthForm.reset();
  }

  async confirmRemoveAuthenticator() {
    if (!this.allowMfa) return;
    if (this.removeAuthForm.invalid) return;
    this.isSaving.set(true);
    this.authSetupMessage.set(null);
    try {
      const challenge = await this.auth.sendMfaChallenge();
      if (!challenge) {
        throw new Error('Failed to start MFA challenge.');
      }
      const { challengeId } = challenge;
      await this.auth.verifyMfa(challengeId, this.removeAuthForm.value.otp!);
      await this.auth.removeAuthenticator();
      this.authSetupMessage.set({
        type: 'success',
        text: 'Authenticator app successfully removed.',
      });
      this.authQrCode.set(null);
      this.authSecret.set(null);
      this.showRemoveAuthForm.set(false);
      this.removeAuthForm.reset();
    } catch (error: any) {
      this.authSetupMessage.set({
        type: 'error',
        text: error.message || 'Invalid code or failed to remove authenticator.',
      });
    } finally {
      this.isSaving.set(false);
    }
  }

  async toggleMfa() {
    if (!this.allowMfa) return;
    const user = this.auth.currentUser();
    if (!user) return;
    this.isSaving.set(true);
    this.mfaMessage.set(null);
    const newStatus = !user.mfa;
    try {
      await this.auth.updateMfa(newStatus);
      this.mfaMessage.set({
        type: 'success',
        text: `MFA ${newStatus ? 'enabled' : 'disabled'} successfully.`,
      });
    } catch (error: any) {
      this.mfaMessage.set({
        type: 'error',
        text: error.message || 'Failed to update MFA settings.',
      });
    } finally {
      this.isSaving.set(false);
    }
  }

  async onUpdatePassword() {
    if (this.passwordForm.invalid) return;
    this.isSaving.set(true);
    this.pwdUpdateMessage.set(null);
    const { oldPassword, newPassword } = this.passwordForm.value;
    try {
      await this.auth.updatePassword(newPassword!, oldPassword!);
      this.pwdUpdateMessage.set({ type: 'success', text: 'Password successfully updated!' });
      this.passwordForm.reset();
    } catch (error: any) {
      this.pwdUpdateMessage.set({
        type: 'error',
        text: error.message || 'Failed to update password. Check old password.',
      });
    } finally {
      this.isSaving.set(false);
    }
  }

  async loadSessions() {
    this.isSessionsLoading.set(true);
    this.sessionMessage.set(null);
    try {
      const sessions = await this.auth.listSessions();
      this.sessions.set(sessions);
    } catch (error: any) {
      this.sessionMessage.set({ type: 'error', text: 'Failed to load sessions.' });
    } finally {
      this.isSessionsLoading.set(false);
    }
  }

  openDeleteSessionModal(session: Models.Session) {
    this.sessionToDelete.set(session);
    this.isDeleteSessionModalOpen.set(true);
  }

  closeDeleteSessionModal() {
    this.isDeleteSessionModalOpen.set(false);
    this.sessionToDelete.set(null);
  }

  async confirmDeleteSession() {
    const session = this.sessionToDelete();
    if (!session) return;

    this.isSaving.set(true);
    this.sessionMessage.set(null);
    try {
      await this.auth.deleteSession(session.$id);
      if (session.current) {
        this.closeDeleteSessionModal();
        await this.auth.logout();
        return;
      }
      this.sessionMessage.set({ type: 'success', text: 'Session revoked successfully.' });
      this.closeDeleteSessionModal();
      await this.loadSessions();
    } catch (error: any) {
      this.sessionMessage.set({
        type: 'error',
        text: error.message || 'Failed to revoke session.',
      });
    } finally {
      this.isSaving.set(false);
    }
  }

  async fetchRecoveryCodes() {
    this.isRecoveryLoading.set(true);
    try {
      const codes = await this.auth.getRecoveryCodes();
      this.recoveryCodes.set(codes);
      this.showRecoveryCodes.set(true);
    } finally {
      this.isRecoveryLoading.set(false);
    }
  }

  async regenerateRecoveryCodes() {
    this.isRecoveryLoading.set(true);
    try {
      const codes = await this.auth.regenerateRecoveryCodes();
      this.recoveryCodes.set(codes);
      this.showRecoveryCodes.set(true);
    } finally {
      this.isRecoveryLoading.set(false);
    }
  }

  hideRecoveryCodes() {
    this.showRecoveryCodes.set(false);
  }

  formatSessionDate(isoDate: string): string {
    const date = new Date(isoDate);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  }
}
