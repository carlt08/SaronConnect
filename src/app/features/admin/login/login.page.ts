import { Component, inject, input, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { saronConfig } from '../../../core/config/saron.config';
import { AuthService } from '../../../core/services/auth.service';
import { IconComponent } from '../../../shared/components/icon/icon.component';
import { LogoComponent } from '../../../shared/components/logo/logo.component';

@Component({
  selector: 'app-login-page',
  imports: [ReactiveFormsModule, RouterLink, IconComponent, LogoComponent],
  template: `
    <div class="login">
      <div class="login__card card card--pad">
        <app-logo />
        @if (demoMode) {
          <h1>Councillor demo login</h1>

          <div class="alert alert--warning" role="note">
            <app-icon name="alert-triangle" />
            <div><strong>Demonstration only.</strong> This login is not secure authentication. The credentials are public and no real accounts exist.</div>
          </div>
        } @else {
          <h1>Staff sign-in</h1>
          <p class="muted">For the ward councillor's office and administrators.</p>
        }

        <form [formGroup]="form" (ngSubmit)="submit()" novalidate>
          <div class="field" [class.field--invalid]="form.controls.email.invalid && form.controls.email.touched">
            <label class="field__label" for="email">Email</label>
            <input id="email" class="input" type="email" formControlName="email" autocomplete="username" />
            @if (form.controls.email.invalid && form.controls.email.touched) {
              <span class="field__error" role="alert">Enter your email address.</span>
            }
          </div>
          <div class="field" [class.field--invalid]="form.controls.password.invalid && form.controls.password.touched">
            <label class="field__label" for="password">Password</label>
            <input id="password" class="input" type="password" formControlName="password" autocomplete="current-password" />
            @if (form.controls.password.invalid && form.controls.password.touched) {
              <span class="field__error" role="alert">Enter your password.</span>
            }
          </div>

          @if (error()) {
            <div class="alert alert--danger" role="alert"><app-icon name="alert-circle" /> <div>{{ error() }}</div></div>
          }

          <button type="submit" class="btn btn--primary btn--lg btn--block" [disabled]="busy()"><app-icon name="log-in" /> {{ demoMode ? 'Sign in to demo' : 'Sign in' }}</button>
          @if (demoMode) {
            <button type="button" class="btn btn--secondary btn--block fill" (click)="fillDemo()">Use demo credentials</button>
          }
        </form>

        @if (demoMode) {
          <p class="small muted creds">Demo email: <code>{{ demo.email }}</code><br />Demo password: <code>{{ demo.password }}</code></p>
        }
        <p class="small"><a routerLink="/">Back to the public site</a></p>
      </div>
    </div>
  `,
  styles: `
    .login {
      min-height: 100vh;
      display: grid;
      place-items: center;
      padding: 1rem;
      background: linear-gradient(180deg, var(--c-green-soft), var(--c-bg));
    }
    .login__card {
      width: min(28rem, 100%);
      display: grid;
      gap: 1rem;
    }
    h1 {
      margin: 0;
      font-size: 1.5rem;
    }
    .fill {
      margin-top: 0.6rem;
    }
    .creds {
      margin: 0;
    }
    code {
      background: var(--c-surface-alt);
      padding: 0.1rem 0.35rem;
      border-radius: 4px;
    }
  `
})
export class LoginPage {
  private readonly fb = inject(FormBuilder).nonNullable;
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  readonly returnUrl = input<string>();
  protected readonly demoMode = saronConfig.demoMode;
  protected readonly demo = saronConfig.demoLogin;
  protected readonly error = signal('');
  protected readonly busy = signal(false);

  protected readonly form = this.fb.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', Validators.required]
  });

  constructor() {
    if (this.auth.isStaff()) {
      void this.router.navigateByUrl('/admin/dashboard');
    }
  }

  protected fillDemo(): void {
    this.form.setValue({ email: this.demo.email, password: this.demo.password });
    this.error.set('');
  }

  protected submit(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid) return;
    const { email, password } = this.form.getRawValue();
    this.busy.set(true);
    this.error.set('');
    this.auth.login(email, password).subscribe((error) => {
      this.busy.set(false);
      if (error) {
        this.error.set(error);
        return;
      }
      const target = this.returnUrl();
      void this.router.navigateByUrl(target && target.startsWith('/admin') && !target.startsWith('//') ? target : '/admin/dashboard');
    });
  }
}
