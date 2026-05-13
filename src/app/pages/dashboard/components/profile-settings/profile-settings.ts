import { Component, effect, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { AuthService } from '../../../../core/services/auth.service';
import { FormField } from '../../../../shared/components/form-field/form-field';

@Component({
  selector: 'app-profile-settings',
  imports: [CommonModule, ReactiveFormsModule, FormField],
  templateUrl: './profile-settings.html',
})
export class ProfileSettings {
  auth = inject(AuthService);
  isSaving = signal(false);
  profileUpdateMessage = signal<{ type: 'success' | 'error'; text: string } | null>(null);
  emailUpdateMessage = signal<{ type: 'success' | 'error'; text: string } | null>(null);
  phoneUpdateMessage = signal<{ type: 'success' | 'error'; text: string } | null>(null);
  verificationMessage = signal<{ type: 'success' | 'error'; text: string } | null>(null);
  private fb = inject(FormBuilder);
  // Profile Form
  profileForm = this.fb.group({
    name: ['', Validators.required],
  });
  // Email Update Form
  emailForm = this.fb.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', Validators.required],
  });
  // Phone Update Form
  phoneForm = this.fb.group({
    phone: ['', [Validators.pattern(/^\+[1-9]\d{1,14}$/)]],
    password: ['', Validators.required],
  });

  constructor() {
    effect(() => {
      const user = this.auth.currentUser();
      if (user) {
        this.profileForm.patchValue({ name: user.name }, { emitEvent: false });
        this.emailForm.patchValue({ email: user.email }, { emitEvent: false });
        this.phoneForm.patchValue({ phone: user.phone }, { emitEvent: false });
      }
    });
  }

  async onUpdateProfile() {
    if (this.profileForm.invalid) return;
    this.isSaving.set(true);
    this.profileUpdateMessage.set(null);
    try {
      await this.auth.updateName(this.profileForm.value.name!);
      this.profileUpdateMessage.set({ type: 'success', text: 'Name successfully updated!' });
    } catch (error: any) {
      this.profileUpdateMessage.set({
        type: 'error',
        text: error.message || 'Failed to update name.',
      });
    } finally {
      this.isSaving.set(false);
    }
  }

  async onUpdateEmail() {
    if (this.emailForm.invalid) return;
    this.isSaving.set(true);
    this.emailUpdateMessage.set(null);
    try {
      await this.auth.updateEmail(this.emailForm.value.email!, this.emailForm.value.password!);
      this.emailUpdateMessage.set({ type: 'success', text: 'Email successfully updated!' });
      this.emailForm.get('password')?.reset();
    } catch (error: any) {
      this.emailUpdateMessage.set({
        type: 'error',
        text: error.message || 'Failed to update email.',
      });
    } finally {
      this.isSaving.set(false);
    }
  }

  async onUpdatePhone() {
    if (this.phoneForm.invalid) return;
    this.isSaving.set(true);
    this.phoneUpdateMessage.set(null);
    try {
      await this.auth.updatePhone(this.phoneForm.value.phone!, this.phoneForm.value.password!);
      this.phoneUpdateMessage.set({ type: 'success', text: 'Phone successfully updated!' });
      this.phoneForm.get('password')?.reset();
    } catch (error: any) {
      this.phoneUpdateMessage.set({
        type: 'error',
        text: error.message || 'Failed to update phone.',
      });
    } finally {
      this.isSaving.set(false);
    }
  }

  async onSendVerification() {
    this.isSaving.set(true);
    this.verificationMessage.set(null);
    try {
      await this.auth.createVerification();
      this.verificationMessage.set({
        type: 'success',
        text: 'Verification email dispatched successfully.',
      });
    } catch (error: any) {
      this.verificationMessage.set({
        type: 'error',
        text: error.message || 'Failed to send verification.',
      });
    } finally {
      this.isSaving.set(false);
    }
  }
}
