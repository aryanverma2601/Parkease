import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { User } from '../../../core/models';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
    <div class="auth-page">
      <div class="auth-left">
        <a routerLink="/" class="brand-link">
          <span class="brand-mark">PE</span>
          <span class="brand-name">ParkEase</span>
        </a>
        <div class="auth-content">
          <span class="eyebrow">CREATE ACCOUNT</span>
          <h1 class="display-2">Get started.</h1>
          <p class="muted mt-4">Create a driver account. Manager and admin access is assigned by the system owner.</p>

          @if (error()) { <div class="alert alert-error mt-4">{{ error() }}</div> }
          @if (success()) { <div class="alert alert-success mt-4">{{ success() }}</div> }

          @if (!pendingVerification()) {
            <form (ngSubmit)="submit()" class="mt-6">
              <div class="field">
                <label>Full Name</label>
                <input name="fullName" [(ngModel)]="fullName" required placeholder="Rahul Sharma">
              </div>
              <div class="field">
                <label>Email</label>
                <input type="email" name="email" [(ngModel)]="email" required placeholder="you@example.com">
              </div>
              <div class="field">
                <label>Phone</label>
                <input name="phone" [(ngModel)]="phone" placeholder="+91 9999999999">
              </div>
              <div class="field">
                <label>Password</label>
                <input type="password" name="password" [(ngModel)]="password" required placeholder="At least 8 characters">
              </div>

              <button type="submit" class="btn btn-primary" style="width:100%; padding: 14px;" [disabled]="loading()">
                @if (loading()) { <span class="spinner"></span> }
                @else { Create account }
              </button>
            </form>

            <div class="auth-divider"><span>or</span></div>

            <div class="oauth-actions">
              <button type="button" class="oauth-button" (click)="continueWithOAuth('google')">
                <span class="provider-mark google-mark">G</span>
                Sign up with Google
              </button>
              <button type="button" class="oauth-button" (click)="continueWithOAuth('github')">
                <span class="provider-mark github-mark">GH</span>
                Sign up with GitHub
              </button>
            </div>
          } @else {
            <form (ngSubmit)="verifyOtp()" class="otp-card mt-6">
              <div>
                <span class="eyebrow">EMAIL OTP</span>
                <p class="muted mt-2">Enter the 6-digit OTP sent to {{ email }}.</p>
              </div>
              <div class="field">
                <label>Verification OTP</label>
                <input
                  name="otp"
                  [(ngModel)]="otp"
                  inputmode="numeric"
                  maxlength="6"
                  required
                  placeholder="123456">
              </div>
              <button type="submit" class="btn btn-primary" style="width:100%; padding: 14px;" [disabled]="loading()">
                @if (loading()) { <span class="spinner"></span> }
                @else { Verify email }
              </button>
              <button type="button" class="resend-button" (click)="resendOtp()" [disabled]="loading()">
                Resend OTP
              </button>
            </form>
          }

          <p class="mt-6 muted">
            Already have an account?
            <a routerLink="/login" class="link">Sign in</a>
          </p>
        </div>
      </div>

      <div class="auth-right">
        <div class="aside">
          <span class="eyebrow accent">WHY PARKEASE</span>
          <ul class="features">
            <li>Real-time spot availability</li>
            <li>GPS-based nearby search</li>
            <li>EV charging & accessibility filters</li>
            <li>Wallet, card, UPI, or pay-on-exit</li>
            <li>Full receipts & booking history</li>
          </ul>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .auth-page { display: grid; grid-template-columns: 1fr 1fr; min-height: 100vh; }
    .auth-left { padding: 32px 60px 40px; display: flex; flex-direction: column; }
    .auth-right { background: var(--ink); color: var(--surface); padding: 60px; display: grid; place-items: center; position: relative; overflow: hidden; }
    .auth-right::before {
      content: ''; position: absolute; width: 500px; height: 500px;
      background: radial-gradient(circle, rgba(232, 255, 74, 0.15), transparent 60%);
      filter: blur(60px);
    }
    .brand-link { display: flex; align-items: center; gap: 10px; font-family: var(--font-display); font-weight: 700; margin-bottom: 32px; }
    .brand-mark { width: 32px; height: 32px; background: var(--ink); color: var(--accent); display: grid; place-items: center; border-radius: 8px; font-family: var(--font-mono); font-size: 0.78rem; }
    .auth-content { max-width: 440px; margin: 0 auto; width: 100%; }
    .muted { color: var(--ink-muted); }
    .link { color: var(--ink); text-decoration: underline; font-weight: 500; }
    .auth-divider {
      display: flex;
      align-items: center;
      gap: 12px;
      margin: 22px 0;
      color: var(--ink-muted);
      font-size: 0.78rem;
      text-transform: uppercase;
      letter-spacing: 0.1em;
    }
    .auth-divider::before,
    .auth-divider::after {
      content: '';
      flex: 1;
      height: 1px;
      background: var(--border);
    }
    .oauth-actions { display: grid; gap: 10px; }
    .otp-card {
      display: grid;
      gap: 18px;
      padding: 22px;
      border: 1px solid var(--border);
      border-radius: var(--r-md);
      background: var(--surface);
      box-shadow: 0 16px 40px rgba(0, 0, 0, 0.06);
    }
    .resend-button {
      border: 0;
      background: transparent;
      color: var(--ink);
      font-weight: 700;
      text-decoration: underline;
      cursor: pointer;
    }
    .resend-button:disabled { opacity: 0.5; cursor: not-allowed; }
    .oauth-button {
      width: 100%;
      min-height: 48px;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 10px;
      padding: 12px 16px;
      border: 1px solid var(--border);
      border-radius: var(--r-sm);
      background: var(--surface);
      color: var(--ink);
      font-weight: 600;
      transition: border-color 0.15s, box-shadow 0.15s, transform 0.15s;
    }
    .oauth-button:hover {
      border-color: var(--ink);
      box-shadow: 0 8px 24px rgba(0, 0, 0, 0.08);
      transform: translateY(-1px);
    }
    .provider-mark {
      width: 24px;
      height: 24px;
      display: grid;
      place-items: center;
      border-radius: 50%;
      font-family: var(--font-mono);
      font-size: 0.7rem;
      font-weight: 700;
    }
    .google-mark {
      color: #1a73e8;
      background: rgba(26, 115, 232, 0.08);
    }
    .github-mark {
      color: var(--surface);
      background: var(--ink);
      font-size: 0.6rem;
    }

    .accent { color: var(--accent); display: block; margin-bottom: 24px; }
    .aside { position: relative; max-width: 380px; }
    .features { list-style: none; }
    .features li {
      padding: 18px 0;
      border-bottom: 1px solid rgba(255,255,255,0.08);
      font-family: var(--font-display);
      font-size: 1.4rem;
      font-weight: 600;
      letter-spacing: -0.02em;
    }
    .features li::before { content: '→ '; color: var(--accent); }

    @media (max-width: 900px) {
      .auth-page { grid-template-columns: 1fr; }
      .auth-right { display: none; }
    }
  `]
})
export class RegisterComponent {
  private auth = inject(AuthService);

  fullName = '';
  email = '';
  phone = '';
  password = '';
  otp = '';
  pendingVerification = signal(false);
  loading = signal(false);
  error = signal<string | null>(null);
  success = signal<string | null>(null);

  submit() {
    this.loading.set(true);
    this.error.set(null);
    this.success.set(null);

    const user: User = {
      fullName: this.fullName,
      email: this.email,
      phone: this.phone,
      passwordHash: this.password, // backend hashes
      role: 'DRIVER'
    };

    this.auth.register(user).subscribe({
      next: () => {
        this.loading.set(false);
        this.pendingVerification.set(true);
        this.success.set('Account created. Enter the OTP sent to your email.');
      },
      error: (err) => {
        this.loading.set(false);
        const message = err.error?.error || 'Registration failed.';
        if (message.toLowerCase().includes('not verified') || message.toLowerCase().includes('otp')) {
          this.pendingVerification.set(true);
          this.success.set('We sent a fresh OTP to your email.');
        }
        this.error.set(message);
      }
    });
  }

  verifyOtp() {
    this.loading.set(true);
    this.error.set(null);
    this.success.set(null);

    this.auth.verifyEmailOtp(this.email, this.otp).subscribe({
      next: (res) => {
        this.loading.set(false);
        this.pendingVerification.set(false);
        this.otp = '';
        this.success.set(res.message || 'Email verified. You can now sign in.');
      },
      error: (err) => {
        this.loading.set(false);
        this.error.set(err.error?.error || 'OTP verification failed.');
      }
    });
  }

  resendOtp() {
    this.loading.set(true);
    this.error.set(null);
    this.success.set(null);

    this.auth.resendVerification(this.email).subscribe({
      next: (res) => {
        this.loading.set(false);
        this.success.set(res.message || 'Verification OTP sent.');
      },
      error: (err) => {
        this.loading.set(false);
        this.error.set(err.error?.error || 'Could not resend OTP.');
      }
    });
  }

  continueWithOAuth(provider: 'google' | 'github') {
    window.location.assign(this.auth.oauthLoginUrl(provider));
  }
}
