import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { NavbarComponent } from '../../../shared/components/navbar.component';
import { LotService } from '../../../core/services/lot.service';
import { BookingService } from '../../../core/services/booking.service';
import { PaymentService } from '../../../core/services/payment.service';
import { AnalyticsService } from '../../../core/services/analytics.service';
import { AuthService } from '../../../core/services/auth.service';
import { ParkingLot, Booking, Payment } from '../../../core/models';

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink, NavbarComponent],
  template: `
    <app-navbar></app-navbar>
    <div class="container" style="padding: 48px 24px;">
      <div class="hero-row">
        <div>
          <span class="eyebrow">ADMIN · CONTROL CENTER</span>
          <h1 class="display-2 mt-2">Platform Overview</h1>
          <p class="muted mt-2">Welcome back, {{ firstName() }}.</p>
        </div>
        <span class="badge badge-success">SYSTEM HEALTHY</span>
      </div>

      <!-- Big KPI cards -->
      <div class="kpis mt-8">
        <div class="kpi kpi-dark">
          <span class="eyebrow accent">TOTAL LOTS</span>
          <div class="kpi-num">{{ lots().length }}</div>
          <div class="kpi-meta">
            <span>{{ approvedLots().length }} approved</span>
            <span class="warning">· {{ pendingLots().length }} pending</span>
          </div>
        </div>
        <div class="kpi">
          <span class="eyebrow">BOOKINGS</span>
          <div class="kpi-num">{{ bookings().length }}</div>
          <div class="kpi-meta muted">
            <span>{{ activeBookings().length }} active</span>
          </div>
        </div>
        <div class="kpi">
          <span class="eyebrow">REVENUE</span>
          <div class="kpi-num">₹{{ totalRevenue().toFixed(0) }}</div>
          <div class="kpi-meta muted">
            <span>{{ payments().length }} transactions</span>
          </div>
        </div>
        <div class="kpi">
          <span class="eyebrow">SPOTS</span>
          <div class="kpi-num">{{ totalSpots() }}</div>
          <div class="kpi-meta muted">
            <span>across all lots</span>
          </div>
        </div>
      </div>

      <!-- Quick actions -->
      <div class="actions mt-6">
        @if (pendingLots().length > 0) {
          <a routerLink="/admin/lots-approval" class="action-pill warning">
            <strong>{{ pendingLots().length }}</strong> lots awaiting approval →
          </a>
        }
        <a routerLink="/admin/users" class="action-pill">Manage users →</a>
        <a routerLink="/admin/all-bookings" class="action-pill">View all bookings →</a>
        <a routerLink="/admin/analytics" class="action-pill">Platform analytics →</a>
      </div>

      <!-- Recent activity -->
      <div class="grid-2 mt-8">
        <div class="card">
          <h2 class="heading-md mb-4">Pending Lot Approvals</h2>
          @if (pendingLots().length === 0) {
            <p class="muted">No pending approvals 🎉</p>
          }
          @for (lot of pendingLots().slice(0, 5); track lot.lotId) {
            <div class="row">
              <div>
                <strong>{{ lot.name }}</strong>
                <div class="muted small">{{ lot.city }} · Manager #{{ lot.managerId }}</div>
              </div>
              <span class="badge badge-warning">PENDING</span>
            </div>
          }
        </div>

        <div class="card">
          <h2 class="heading-md mb-4">Recent Bookings</h2>
          @if (bookings().length === 0) {
            <p class="muted">No bookings yet.</p>
          }
          @for (b of recentBookings(); track b.bookingId) {
            <div class="row">
              <div>
                <strong>#{{ b.bookingId }} · Lot {{ b.lotId }}</strong>
                <div class="muted small">{{ b.startTime | date:'short' }}</div>
              </div>
              <span class="badge" [class]="badgeFor(b.status)">{{ b.status }}</span>
            </div>
          }
        </div>
      </div>
    </div>
  `,
  styles: [`
    :host { display: block; background: #fafafa; min-height: 100vh; }
    .hero-row { display: flex; justify-content: space-between; align-items: end; flex-wrap: wrap; gap: 16px; }
    .muted { color: var(--ink-muted); }
    .small { font-size: 0.85rem; }
    .kpis { display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px; }
    .kpi { background: var(--surface); padding: 28px; border: 1px solid var(--border); border-radius: var(--r-lg); }
    .kpi-dark { background: var(--ink); color: var(--surface); border-color: var(--ink); }
    .kpi-dark .kpi-meta { color: var(--ink-soft); }
    .accent { color: var(--accent); }
    .kpi .eyebrow { display: block; margin-bottom: 16px; }
    .kpi-num { font-family: var(--font-display); font-size: 3rem; font-weight: 700; line-height: 1; letter-spacing: -0.03em; margin-bottom: 8px; }
    .kpi-meta { display: flex; gap: 8px; font-size: 0.85rem; }
    .warning { color: var(--accent-warm); }
    .actions { display: flex; gap: 12px; flex-wrap: wrap; }
    .action-pill {
      padding: 14px 24px; background: var(--surface); border: 1px solid var(--border);
      border-radius: 999px; font-size: 0.9rem; transition: all 0.18s;
    }
    .action-pill:hover { background: var(--ink); color: var(--surface); border-color: var(--ink); }
    .action-pill.warning { background: rgba(255, 107, 44, 0.1); border-color: rgba(255, 107, 44, 0.3); color: var(--accent-warm); }
    .action-pill.warning:hover { background: var(--accent-warm); color: var(--surface); border-color: var(--accent-warm); }
    .grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 24px; }
    .row { padding: 14px 0; border-bottom: 1px solid var(--border); display: flex; justify-content: space-between; align-items: center; }
    .row:last-child { border-bottom: none; padding-bottom: 0; }
    @media (max-width: 900px) { .kpis { grid-template-columns: repeat(2, 1fr); } .grid-2 { grid-template-columns: 1fr; } }
  `]
})
export class AdminDashboardComponent implements OnInit {
  private lotSvc = inject(LotService);
  private bkSvc = inject(BookingService);
  private paySvc = inject(PaymentService);
  private auth = inject(AuthService);

  lots = signal<ParkingLot[]>([]);
  bookings = signal<Booking[]>([]);
  payments = signal<Payment[]>([]);

  user = computed(() => this.auth.currentUser());
  firstName = computed(() => this.user()?.fullName?.split(' ')[0] ?? 'Admin');
  approvedLots = computed(() => this.lots().filter(l => l.isApproved));
  pendingLots = computed(() => this.lots().filter(l => !l.isApproved));
  totalSpots = computed(() => this.lots().reduce((s, l) => s + (l.totalSpots || 0), 0));
  activeBookings = computed(() => this.bookings().filter(b => b.status === 'ACTIVE' || b.status === 'RESERVED'));
  totalRevenue = computed(() => this.payments().filter(p => p.status === 'PAID').reduce((s, p) => s + p.amount, 0));
  recentBookings = computed(() => [...this.bookings()].sort((a, b) => (b.bookingId || 0) - (a.bookingId || 0)).slice(0, 5));

  ngOnInit() {
    this.lotSvc.getAll().subscribe(l => this.lots.set(l));
    this.bkSvc.getAll().subscribe(b => this.bookings.set(b));
    this.paySvc.getAll().subscribe(p => this.payments.set(p));
  }

  badgeFor(status: string | undefined): string {
    return status === 'ACTIVE' ? 'badge-success'
         : status === 'RESERVED' ? 'badge-info'
         : status === 'COMPLETED' ? 'badge-neutral'
         : 'badge-danger';
  }
}
