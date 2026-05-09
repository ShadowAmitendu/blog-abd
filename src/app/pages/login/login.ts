import { Component, inject, signal, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { AuthService } from '../../core/services/auth.service';
import { Meta } from '@angular/platform-browser';
import { Router } from '@angular/router';
import { Button } from '../../shared/components/button/button';

@Component({
  selector: 'app-login',
  imports: [CommonModule, ReactiveFormsModule, Button],
  templateUrl: './login.html'
})
export class Login {
  private fb = inject(FormBuilder);
  private auth = inject(AuthService);
  private meta = inject(Meta);
  private router = inject(Router);

  constructor() {
    this.meta.addTag({ name: 'robots', content: 'noindex, nofollow' });
    effect(() => {
      if (this.auth.currentUser()) {
        this.router.navigate(['/dashboard']);
      }
    });
  }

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
