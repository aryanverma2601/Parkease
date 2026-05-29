import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-login',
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
          <span class="eyebrow">SIGN IN</span>
          <h1 class="display-2">Welcome back.</h1>
          <p class="muted mt-4">Sign in to find parking, manage your lots, or oversee the platform.</p>

          @if (error()) {
            <div class="alert alert-error mt-6">{{ error() }}</div>
          }

          <form (ngSubmit)="submit()" class="mt-6">
            <div class="field">
              <label>Email</label>
              <input type="email" name="email" [(ngModel)]="email" required placeholder="you@example.com">
            </div>
            <div class="field">
              <label>Password</label>
              <input type="password" name="password" [(ngModel)]="password" required placeholder="••••••••">
            </div>

            <button type="submit" class="btn btn-primary" style="width:100%; padding: 14px;" [disabled]="loading()">
              @if (loading()) { <span class="spinner"></span> }
              @else { Sign in → }
            </button>
          </form>

          <div class="auth-divider"><span>or</span></div>

          <div class="oauth-actions">
            <button type="button" class="oauth-button" (click)="continueWithOAuth('google')">
              <span class="provider-mark google-mark">G</span>
              Continue with Google
            </button>
            <button type="button" class="oauth-button" (click)="continueWithOAuth('github')">
              <span class="provider-mark github-mark">GH</span>
              Continue with GitHub
            </button>
          </div>

          <p class="mt-6 muted">
            Don't have an account?
            <a routerLink="/register" class="link">Create one</a>
          </p>
        </div>
      </div>

      <div class="auth-right">
        <div class="quote">
          <p class="quote-text">"The parking layer for modern cities."</p>
          <p class="mono small">— ParkEase, 2026</p>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .auth-page { display: grid; grid-template-columns: 1fr 1fr; min-height: 100vh; }
    .auth-left { padding: 40px 60px; display: flex; flex-direction: column; }
    .auth-right {
      background: var(--ink);
      color: var(--surface);
      padding: 60px;
      display: grid;
      place-items: center;
      position: relative;
      overflow: hidden;
    }
    .auth-right::before {
      content: '';
      position: absolute;
      width: 500px; height: 500px;
      background: radial-gradient(circle, rgba(232, 255, 74, 0.15), transparent 60%);
      filter: blur(60px);
    }
    .brand-link {
      display: flex; align-items: center; gap: 10px;
      font-family: var(--font-display); font-weight: 700;
      margin-bottom: auto;
    }
    .brand-mark {
      width: 32px; height: 32px; background: var(--ink); color: var(--accent);
      display: grid; place-items: center; border-radius: 8px;
      font-family: var(--font-mono); font-size: 0.78rem;
    }
    .auth-content { max-width: 420px; margin: 0 auto; width: 100%; }
    .muted { color: var(--ink-muted); }
    .small { font-size: 0.7rem; letter-spacing: 0.1em; opacity: 0.6; margin-top: 16px; }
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
    .quote { position: relative; max-width: 420px; }
    .quote-text {
      font-family: var(--font-display);
      font-size: clamp(1.6rem, 3vw, 2.4rem);
      font-weight: 600;
      line-height: 1.2;
      font-style: italic;
    }
    @media (max-width: 900px) {
      .auth-page { grid-template-columns: 1fr; }
      .auth-right { display: none; }
    }
  `]
})
export class LoginComponent implements OnInit {
  private auth = inject(AuthService);
  private router = inject(Router);

  email = '';
  password = '';
  loading = signal(false);
  error = signal<string | null>(null);

  ngOnInit() {
    if (this.auth.isAuthenticated()) {
      this.navigateByRole();
    }
  }

  submit() {
    this.loading.set(true);
    this.error.set(null);
    this.auth.login(this.email, this.password).subscribe({
      next: () => {
        // Wait briefly for user fetch
        setTimeout(() => {
          this.loading.set(false);
          this.navigateByRole();
        }, 600);
      },
      error: (err) => {
        this.loading.set(false);
        this.error.set(err.error?.error || 'Login failed. Check your credentials.');
      }
    });
  }

  continueWithOAuth(provider: 'google' | 'github') {
    window.location.assign(this.auth.oauthLoginUrl(provider));
  }

  private navigateByRole() {
    const role = this.auth.role();
    if (role === 'DRIVER') this.router.navigate(['/driver/dashboard']);
    else if (role === 'MANAGER') this.router.navigate(['/manager/dashboard']);
    else if (role === 'ADMIN') this.router.navigate(['/admin/dashboard']);
    else this.router.navigate(['/']);
  }
}
