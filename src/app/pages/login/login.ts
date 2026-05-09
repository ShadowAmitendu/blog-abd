import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-login',
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './login.html'
})
export class Login {
  private fb = inject(FormBuilder);
  private auth = inject(AuthService);

  loginForm = this.fb.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', Validators.required]
  });

  isSubmitting = signal(false);
  errorMsg = signal('');

  async onSubmit() {
    if (this.loginForm.invalid) return;

    this.isSubmitting.set(true);
    this.errorMsg.set('');

    const { email, password } = this.loginForm.value;

    try {
      await this.auth.login(email!, password!);
    } catch (err: any) {
      this.errorMsg.set(err.message || 'Failed to login. Please check your credentials.');
    } finally {
      this.isSubmitting.set(false);
    }
  }
}
