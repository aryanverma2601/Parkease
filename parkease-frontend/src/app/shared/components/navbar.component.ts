import { Component, OnDestroy, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { NotificationService } from '../../core/services/notification.service';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive],
  template: `
    <nav class="nav">
      <div class="nav-inner">
        <a routerLink="/" class="brand">
          <span class="brand-mark">PE</span>
          <span class="brand-name">ParkEase</span>
        </a>

        @if (user()) {
          <div class="nav-links">
            @if (role() === 'DRIVER') {
              <a routerLink="/driver/dashboard" routerLinkActive="active">Dashboard</a>
              <a routerLink="/driver/search" routerLinkActive="active">Find Parking</a>
              <a routerLink="/driver/bookings" routerLinkActive="active">My Bookings</a>
              <a routerLink="/driver/vehicles" routerLinkActive="active">Vehicles</a>
              <a routerLink="/driver/payments" routerLinkActive="active">Payments</a>
            }
            @if (role() === 'MANAGER') {
              <a routerLink="/manager/dashboard" routerLinkActive="active">Dashboard</a>
              <a routerLink="/manager/lots" routerLinkActive="active">My Lots</a>
              <a routerLink="/manager/bookings" routerLinkActive="active">Bookings</a>
              <a routerLink="/manager/analytics" routerLinkActive="active">Analytics</a>
            }
            @if (role() === 'ADMIN') {
              <a routerLink="/admin/dashboard" routerLinkActive="active">Dashboard</a>
              <a routerLink="/admin/users" routerLinkActive="active">Users</a>
              <a routerLink="/admin/lots-approval" routerLinkActive="active">Lot Approval</a>
              <a routerLink="/admin/all-bookings" routerLinkActive="active">Bookings</a>
              <a routerLink="/admin/analytics" routerLinkActive="active">Analytics</a>
            }
          </div>

          <div class="nav-actions">
            <span class="user-pill">
              <span class="user-role">{{ role() }}</span>
              <span class="user-name">{{ user()?.fullName }}</span>
            </span>
            <a routerLink="/notifications" routerLinkActive="active" class="notification-link">
              Notifications
              @if (unread() > 0) { <span class="notification-count">{{ unread() }}</span> }
            </a>
            <a routerLink="/profile" class="btn btn-ghost btn-sm">Profile</a>
            <button class="btn btn-primary btn-sm" (click)="logout()">Logout</button>
          </div>
        } @else {
          <div class="nav-actions">
            <a routerLink="/login" class="btn btn-ghost btn-sm">Sign in</a>
            <a routerLink="/register" class="btn btn-accent btn-sm">Get started →</a>
          </div>
        }
      </div>
    </nav>
  `,
  styles: [`
    .nav {
      position: sticky;
      top: 0;
      z-index: 100;
      background: rgba(255, 255, 255, 0.85);
      backdrop-filter: blur(20px);
      -webkit-backdrop-filter: blur(20px);
      border-bottom: 1px solid var(--border);
    }
    .nav-inner {
      max-width: 1280px;
      margin: 0 auto;
      padding: 14px 24px;
      display: flex;
      align-items: center;
      gap: 32px;
    }
    .brand {
      display: flex;
      align-items: center;
      gap: 10px;
      font-family: var(--font-display);
      font-weight: 700;
      letter-spacing: -0.02em;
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
      font-weight: 700;
    }
    .brand-name { font-size: 1.15rem; }
    .nav-links {
      display: flex;
      gap: 6px;
      flex: 1;
      margin-left: 16px;
    }
    .nav-links a {
      padding: 8px 14px;
      border-radius: 999px;
      font-size: 0.88rem;
      font-weight: 500;
      color: var(--ink-muted);
      transition: all 0.15s;
    }
    .nav-links a:hover { background: rgba(0,0,0,0.05); color: var(--ink); }
    .nav-links a.active { background: var(--ink); color: var(--surface); }
    .nav-actions {
      display: flex;
      align-items: center;
      gap: 10px;
      margin-left: auto;
    }
    .user-pill {
      display: flex;
      flex-direction: column;
      align-items: flex-end;
      line-height: 1.1;
      margin-right: 4px;
    }
    .user-role {
      font-family: var(--font-mono);
      font-size: 0.62rem;
      letter-spacing: 0.1em;
      text-transform: uppercase;
      color: var(--ink-muted);
    }
    .user-name {
      font-size: 0.85rem;
      font-weight: 500;
    }
    .notification-link {
      position: relative;
      padding: 8px 12px;
      border-radius: 999px;
      font-size: 0.85rem;
      font-weight: 500;
      color: var(--ink-muted);
      border: 1px solid var(--border);
      background: var(--surface);
    }
    .notification-link.active,
    .notification-link:hover {
      color: var(--ink);
      border-color: var(--ink);
    }
    .notification-count {
      min-width: 18px;
      height: 18px;
      padding: 0 5px;
      margin-left: 6px;
      display: inline-grid;
      place-items: center;
      border-radius: 999px;
      background: var(--accent);
      color: var(--ink);
      font-family: var(--font-mono);
      font-size: 0.7rem;
      font-weight: 700;
    }
    @media (max-width: 768px) {
      .nav-links { display: none; }
      .user-pill { display: none; }
    }
  `]
})
export class NavbarComponent implements OnInit, OnDestroy {
  private auth = inject(AuthService);
  private notifications = inject(NotificationService);
  private router = inject(Router);
  private timer: number | null = null;

  user = computed(() => this.auth.currentUser());
  role = computed(() => this.auth.role());
  unread = signal(0);

  ngOnInit() {
    this.refreshUnread();
    this.timer = window.setInterval(() => this.refreshUnread(), 60000);
  }

  ngOnDestroy() {
    if (this.timer !== null) {
      window.clearInterval(this.timer);
    }
  }

  logout() {
    this.auth.logout();
    this.router.navigate(['/']);
  }

  private refreshUnread() {
    const userId = this.user()?.userId;
    if (!userId) {
      this.unread.set(0);
      return;
    }
    this.notifications.unreadCount(userId).subscribe({
      next: ({ unread }) => this.unread.set(unread),
      error: () => this.unread.set(0)
    });
  }
}
