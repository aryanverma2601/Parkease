import { Component, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { NavbarComponent } from '../../shared/components/navbar.component';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-landing',
  standalone: true,
  imports: [CommonModule, RouterLink, NavbarComponent],
  template: `
    <app-navbar></app-navbar>

    <main class="landing">
      <!-- Hero -->
      <section class="hero">
        <div class="container">
          <div class="hero-grid">
            <div class="hero-left fade-up">
              <span class="eyebrow">SMART PARKING · v1.0 · 2026</span>
              <h1 class="display-1">
                Find. Reserve.<br>
                <span class="italic">Park.</span> Effortlessly.
              </h1>
              <p class="hero-lead">
                The parking layer for modern cities. Discover real-time availability,
                reserve a spot before you arrive, and check out in one tap.
              </p>
              <div class="hero-actions">
                @if (isAuthenticated()) {
                  <button type="button" class="btn btn-accent" (click)="goToDashboard()">
                    Go to dashboard →
                  </button>
                } @else {
                  <a routerLink="/register" class="btn btn-accent">
                    Start parking smart →
                  </a>
                  <a routerLink="/login" class="btn btn-ghost">
                    Sign in
                  </a>
                }
              </div>

              <div class="hero-stats">
                <div class="stat">
                  <span class="stat-num">500+</span>
                  <span class="stat-label">Lots onboarded</span>
                </div>
                <div class="stat">
                  <span class="stat-num">12k</span>
                  <span class="stat-label">Spots available</span>
                </div>
                <div class="stat">
                  <span class="stat-num">99.9%</span>
                  <span class="stat-label">Uptime</span>
                </div>
              </div>
            </div>

            <div class="hero-right fade-up">
              <div class="hero-card">
                <div class="card-head">
                  <span class="live-dot"></span>
                  <span class="mono">LIVE · CENTRAL MALL</span>
                </div>
                <div class="card-body">
                  <div class="availability-ring">
                    <svg viewBox="0 0 100 100">
                      <circle cx="50" cy="50" r="44" fill="none" stroke="rgba(255,255,255,0.12)" stroke-width="6"/>
                      <circle cx="50" cy="50" r="44" fill="none" stroke="#e8ff4a" stroke-width="6"
                        stroke-dasharray="276" stroke-dashoffset="83" stroke-linecap="round"
                        transform="rotate(-90 50 50)"/>
                    </svg>
                    <div class="ring-text">
                      <span class="ring-num">38</span>
                      <span class="ring-label">/ 50 free</span>
                    </div>
                  </div>
                  <div class="spots-row">
                    <span class="spot-chip avail">A1</span>
                    <span class="spot-chip avail">A2</span>
                    <span class="spot-chip taken">A3</span>
                    <span class="spot-chip avail ev">EV1</span>
                    <span class="spot-chip avail">B1</span>
                    <span class="spot-chip taken">B2</span>
                    <span class="spot-chip avail">B3</span>
                    <span class="spot-chip avail h">H1</span>
                  </div>
                  <div class="card-foot">
                    <div>
                      <span class="mono small">FROM</span>
                      <strong>₹50/hr</strong>
                    </div>
                    <div>
                      <span class="mono small">DISTANCE</span>
                      <strong>0.3 km</strong>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- How it works -->
      <section class="how">
        <div class="container">
          <div class="how-head">
            <span class="eyebrow">HOW IT WORKS</span>
            <h2 class="display-2">Three steps. No tickets. No paper.</h2>
          </div>
          <div class="steps">
            <div class="step fade-up">
              <span class="step-num">01</span>
              <h3 class="heading-md">Discover</h3>
              <p>Find lots near you using GPS proximity or search by city. See real-time availability before you go.</p>
            </div>
            <div class="step fade-up">
              <span class="step-num">02</span>
              <h3 class="heading-md">Reserve</h3>
              <p>Pick a specific spot for a time window. Filter by EV charging, vehicle type, or accessibility.</p>
            </div>
            <div class="step fade-up">
              <span class="step-num">03</span>
              <h3 class="heading-md">Park</h3>
              <p>Check in digitally on arrival, check out when you leave. Pay online or at the gate. Get a PDF receipt.</p>
            </div>
          </div>
        </div>
      </section>

      <!-- For roles -->
      <section class="roles">
        <div class="container">
          <div class="roles-grid">
            <div class="role-card driver fade-up">
              <span class="eyebrow">FOR DRIVERS</span>
              <h3 class="heading-lg">Park anywhere. Without circling.</h3>
              <ul>
                <li>Reserve a spot in advance or walk-in</li>
                <li>Multi-vehicle support, EV charging filters</li>
                <li>Wallet, card, UPI, or pay-on-exit</li>
                <li>Full booking history & receipts</li>
              </ul>
              <a routerLink="/register" class="btn btn-primary">Sign up as a Driver →</a>
            </div>

            <div class="role-card manager fade-up">
              <span class="eyebrow">FOR LOT MANAGERS</span>
              <h3 class="heading-lg">Run your lot like software.</h3>
              <ul>
                <li>Bulk-create spots with per-spot pricing</li>
                <li>Real-time occupancy & peak-hour analytics</li>
                <li>Daily revenue reports, downloadable</li>
                <li>Toggle open/closed in one tap</li>
              </ul>
              <a routerLink="/register" class="btn btn-accent">List your lot →</a>
            </div>
          </div>
        </div>
      </section>

      <!-- Footer -->
      <footer class="footer">
        <div class="container">
          <div class="footer-row">
            <div>
              <strong class="footer-brand">ParkEase</strong>
              <p class="mono small">v1.0 · 2026 · Bridgelabz Case Study</p>
            </div>
            <div class="footer-links">
              <a href="#">Privacy</a>
              <a href="#">Terms</a>
              <a href="#">API Docs</a>
              <a href="#">Contact</a>
            </div>
          </div>
        </div>
      </footer>
    </main>
  `,
  styles: [`
    :host { display: block; background: #fafafa; }

    /* HERO */
    .hero {
      position: relative;
      padding: 80px 0 100px;
      overflow: hidden;
    }
    .hero::before {
      content: '';
      position: absolute;
      top: -200px;
      right: -200px;
      width: 600px;
      height: 600px;
      background: radial-gradient(circle, rgba(232, 255, 74, 0.4), transparent 65%);
      border-radius: 50%;
      filter: blur(60px);
      pointer-events: none;
    }
    .hero-grid {
      display: grid;
      grid-template-columns: 1.1fr 0.9fr;
      gap: 60px;
      align-items: center;
      position: relative;
    }
    .hero-left .eyebrow { display: block; margin-bottom: 28px; }
    .italic { font-style: italic; font-weight: 400; }
    .hero-lead {
      font-size: 1.2rem;
      line-height: 1.5;
      max-width: 520px;
      color: var(--ink-muted);
      margin: 28px 0 36px;
    }
    .hero-actions {
      display: flex;
      gap: 12px;
      margin-bottom: 56px;
    }
    .hero-actions .btn { padding: 16px 28px; font-size: 1rem; }
    .hero-stats {
      display: flex;
      gap: 40px;
      padding-top: 32px;
      border-top: 1px solid var(--border);
    }
    .stat-num {
      display: block;
      font-family: var(--font-display);
      font-weight: 700;
      font-size: 2.5rem;
      letter-spacing: -0.03em;
      line-height: 1;
    }
    .stat-label {
      display: block;
      font-family: var(--font-mono);
      font-size: 0.7rem;
      text-transform: uppercase;
      letter-spacing: 0.1em;
      color: var(--ink-muted);
      margin-top: 6px;
    }

    /* HERO CARD */
    .hero-right { display: flex; justify-content: center; }
    .hero-card {
      background: var(--bg);
      color: var(--surface);
      border-radius: 28px;
      padding: 28px;
      width: 100%;
      max-width: 420px;
      box-shadow: 0 30px 80px rgba(0, 0, 0, 0.18);
      transform: rotate(-1.5deg);
      transition: transform 0.3s;
    }
    .hero-card:hover { transform: rotate(0deg); }
    .card-head {
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: 0.7rem;
      letter-spacing: 0.12em;
      color: var(--ink-soft);
      margin-bottom: 28px;
    }
    .availability-ring {
      position: relative;
      width: 200px;
      height: 200px;
      margin: 0 auto 28px;
    }
    .availability-ring svg { width: 100%; height: 100%; }
    .ring-text {
      position: absolute;
      inset: 0;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
    }
    .ring-num {
      font-family: var(--font-display);
      font-weight: 700;
      font-size: 4rem;
      line-height: 1;
      letter-spacing: -0.03em;
    }
    .ring-label {
      font-family: var(--font-mono);
      font-size: 0.75rem;
      letter-spacing: 0.1em;
      color: var(--ink-soft);
      margin-top: 4px;
    }
    .spots-row {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 6px;
      margin-bottom: 24px;
    }
    .spot-chip {
      padding: 10px 0;
      text-align: center;
      border-radius: 8px;
      font-family: var(--font-mono);
      font-size: 0.78rem;
      font-weight: 500;
    }
    .spot-chip.avail { background: rgba(232, 255, 74, 0.15); color: var(--accent); border: 1px solid rgba(232, 255, 74, 0.3); }
    .spot-chip.taken { background: rgba(255, 255, 255, 0.06); color: var(--ink-soft); border: 1px solid rgba(255, 255, 255, 0.1); text-decoration: line-through; }
    .spot-chip.ev { background: rgba(74, 158, 255, 0.18); color: var(--accent-cool); border-color: rgba(74, 158, 255, 0.3); }
    .spot-chip.h { background: rgba(255, 107, 44, 0.15); color: var(--accent-warm); border-color: rgba(255, 107, 44, 0.3); }
    .card-foot {
      display: flex;
      justify-content: space-between;
      padding-top: 20px;
      border-top: 1px solid rgba(255, 255, 255, 0.08);
    }
    .card-foot strong { display: block; font-size: 1.2rem; margin-top: 2px; }
    .small { font-size: 0.65rem; letter-spacing: 0.1em; color: var(--ink-soft); }

    /* HOW */
    .how {
      padding: 100px 0;
      background: var(--ink);
      color: var(--surface);
    }
    .how-head { margin-bottom: 64px; max-width: 720px; }
    .how-head .eyebrow { color: var(--accent); margin-bottom: 16px; display: block; }
    .steps { display: grid; grid-template-columns: repeat(3, 1fr); gap: 32px; }
    .step {
      padding: 32px;
      border: 1px solid rgba(255, 255, 255, 0.08);
      border-radius: var(--r-lg);
      transition: all 0.3s;
    }
    .step:hover {
      border-color: var(--accent);
      transform: translateY(-4px);
    }
    .step-num {
      display: inline-block;
      font-family: var(--font-mono);
      font-size: 0.85rem;
      letter-spacing: 0.1em;
      color: var(--accent);
      margin-bottom: 24px;
    }
    .step h3 { margin-bottom: 12px; }
    .step p { color: var(--ink-soft); line-height: 1.6; }

    /* ROLES */
    .roles { padding: 100px 0; }
    .roles-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 32px; }
    .role-card {
      padding: 48px;
      border-radius: var(--r-xl);
      transition: transform 0.3s;
    }
    .role-card:hover { transform: translateY(-4px); }
    .role-card.driver { background: var(--surface); border: 1px solid var(--border); }
    .role-card.manager { background: var(--ink); color: var(--surface); }
    .role-card.manager .eyebrow { color: var(--accent); }
    .role-card .eyebrow { display: block; margin-bottom: 14px; }
    .role-card h3 { margin-bottom: 24px; max-width: 380px; }
    .role-card ul { list-style: none; margin-bottom: 32px; }
    .role-card li {
      padding: 12px 0;
      border-bottom: 1px solid rgba(0, 0, 0, 0.06);
      font-size: 0.95rem;
    }
    .role-card.manager li { border-color: rgba(255, 255, 255, 0.08); }
    .role-card li::before { content: '→ '; color: var(--ink-muted); margin-right: 8px; }
    .role-card.manager li::before { color: var(--accent); }

    /* FOOTER */
    .footer {
      padding: 48px 0;
      background: var(--ink);
      color: var(--ink-soft);
      border-top: 1px solid rgba(255, 255, 255, 0.08);
    }
    .footer-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 20px;
    }
    .footer-brand {
      font-family: var(--font-display);
      font-size: 1.4rem;
      color: var(--surface);
      display: block;
      margin-bottom: 4px;
    }
    .footer-links { display: flex; gap: 24px; }
    .footer-links a { font-size: 0.9rem; transition: color 0.15s; }
    .footer-links a:hover { color: var(--accent); }

    @media (max-width: 900px) {
      .hero-grid, .roles-grid, .steps { grid-template-columns: 1fr; }
      .hero-card { transform: none; }
      .hero-stats { gap: 24px; flex-wrap: wrap; }
    }
  `]
})
export class LandingComponent {
  private auth = inject(AuthService);
  private router = inject(Router);

  isAuthenticated = computed(() => this.auth.isAuthenticated());

  goToDashboard() {
    const role = this.auth.role();
    if (role === 'DRIVER') this.router.navigate(['/driver/dashboard']);
    else if (role === 'MANAGER') this.router.navigate(['/manager/dashboard']);
    else if (role === 'ADMIN') this.router.navigate(['/admin/dashboard']);
    else this.router.navigate(['/']);
  }
}
