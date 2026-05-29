import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-oauth-redirect',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <div class="oauth-page">
      <a routerLink="/" class="brand-link">
        <span class="brand-mark">PE</span>
        <span class="brand-name">ParkEase</span>
      </a>

      <main class="oauth-panel">
        @if (error()) {
          <span class="eyebrow">AUTH ERROR</span>
          <h1 class="heading-lg mt-4">Sign in could not be completed.</h1>
          <p class="muted mt-4">{{ error() }}</p>
          <a routerLink="/login" class="btn btn-primary mt-6">Back to sign in</a>
        } @else {
          <span class="eyebrow">AUTHENTICATING</span>
          <h1 class="heading-lg mt-4">Finishing your sign in.</h1>
          <div class="loading-row mt-6">
            <span class="spinner"></span>
            <span class="muted">Securing your ParkEase session</span>
          </div>
        }
      </main>
    </div>
  `,
  styles: [`
    .oauth-page {
      min-height: 100vh;
      display: flex;
      flex-direction: column;
      padding: 40px 60px;
      background: var(--surface);
    }
    .brand-link {
      display: flex;
      align-items: center;
      gap: 10px;
      font-family: var(--font-display);
      font-weight: 700;
    }
    .brand-mark {
      width: 32px;
      height: 32px;
      background: var(--ink);
      color: var(--accent);
      display: grid;
      place-items: center;
      border-radius: 8px;
      font-family: var(--font-mono);
      font-size: 0.78rem;
    }
    .oauth-panel {
      width: min(440px, 100%);
      margin: auto;
    }
    .loading-row {
      display: flex;
      align-items: center;
      gap: 12px;
    }
    .muted { color: var(--ink-muted); }
    @media (max-width: 700px) {
      .oauth-page { padding: 32px 24px; }
    }
  `]
})
export class OAuthRedirectComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private auth = inject(AuthService);

  error = signal<string | null>(null);

  ngOnInit(): void {
    const token = this.route.snapshot.queryParamMap.get('token');
    const error = this.route.snapshot.queryParamMap.get('error');

    if (error) {
      this.error.set(error);
      return;
    }

    if (!token) {
      this.error.set('OAuth provider did not return a login token.');
      return;
    }

    this.auth.completeOAuthLogin(token).subscribe({
      next: () => this.routeByRole(),
      error: (err) => {
        this.auth.logout();
        this.error.set(err.error?.error || err.message || 'Could not finish OAuth sign in.');
      }
    });
  }

  private routeByRole(): void {
    const role = this.auth.role();
    if (role === 'DRIVER') this.router.navigate(['/driver/dashboard']);
    else if (role === 'MANAGER') this.router.navigate(['/manager/dashboard']);
    else if (role === 'ADMIN') this.router.navigate(['/admin/dashboard']);
    else this.router.navigate(['/']);
  }
}
