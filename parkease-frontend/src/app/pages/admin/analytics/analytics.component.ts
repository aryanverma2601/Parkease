import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { NavbarComponent } from '../../../shared/components/navbar.component';
import { AnalyticsService } from '../../../core/services/analytics.service';
import { LotService } from '../../../core/services/lot.service';
import { BookingService } from '../../../core/services/booking.service';
import { PaymentService } from '../../../core/services/payment.service';
import { NotificationService } from '../../../core/services/notification.service';
import { ParkingLot, Booking, Payment } from '../../../core/models';

@Component({
  selector: 'app-admin-analytics',
  standalone: true,
  imports: [CommonModule, FormsModule, NavbarComponent],
  template: `
    <app-navbar></app-navbar>
    <div class="container" style="padding: 48px 24px;">
      <span class="eyebrow">ADMIN · ANALYTICS</span>
      <h1 class="display-2 mt-2">Platform Analytics</h1>

      <div class="kpis mt-8">
        <div class="kpi kpi-dark">
          <span class="eyebrow accent">TOTAL REVENUE</span>
          <div class="kpi-num">₹{{ totalRevenue().toFixed(0) }}</div>
          <span class="small">From {{ paidCount() }} paid bookings</span>
        </div>
        <div class="kpi">
          <span class="eyebrow">PLATFORM LOTS</span>
          <div class="kpi-num">{{ lots().length }}</div>
          <span class="muted small">{{ openLots() }} currently open</span>
        </div>
        <div class="kpi">
          <span class="eyebrow">BOOKINGS</span>
          <div class="kpi-num">{{ bookings().length }}</div>
          <span class="muted small">{{ completedBookings() }} completed</span>
        </div>
        <div class="kpi">
          <span class="eyebrow">SUCCESS RATE</span>
          <div class="kpi-num">{{ successRate().toFixed(1) }}%</div>
          <span class="muted small">Bookings → completed</span>
        </div>
      </div>

      <div class="grid-2 mt-8">
        <div class="card">
          <h2 class="heading-md mb-4">Lots by City</h2>
          @for (entry of byCity(); track entry.city) {
            <div class="city-row">
              <span class="city-name">{{ entry.city }}</span>
              <div class="city-bar">
                <div class="city-fill" [style.width.%]="(entry.count / maxCityCount()) * 100"></div>
              </div>
              <span class="mono">{{ entry.count }}</span>
            </div>
          }
        </div>

        <div class="card">
          <h2 class="heading-md mb-4">Booking Status Distribution</h2>
          <div class="status-grid">
            <div class="status-item">
              <div class="status-num">{{ count('RESERVED') }}</div>
              <span class="badge badge-info">RESERVED</span>
            </div>
            <div class="status-item">
              <div class="status-num">{{ count('ACTIVE') }}</div>
              <span class="badge badge-success">ACTIVE</span>
            </div>
            <div class="status-item">
              <div class="status-num">{{ count('COMPLETED') }}</div>
              <span class="badge badge-neutral">COMPLETED</span>
            </div>
            <div class="status-item">
              <div class="status-num">{{ count('CANCELLED') }}</div>
              <span class="badge badge-danger">CANCELLED</span>
            </div>
          </div>
        </div>
      </div>

      <!-- Broadcast notifications -->
      <div class="card mt-8 broadcast-card">
        <h2 class="heading-md mb-4">📢 Broadcast Notification</h2>
        <p class="muted small mb-4">Send a system-wide announcement to specific users.</p>

        @if (broadcastMsg()) { <div class="alert alert-success">{{ broadcastMsg() }}</div> }
        @if (broadcastErr()) { <div class="alert alert-error">{{ broadcastErr() }}</div> }

        <div class="field"><label>Recipient User IDs (comma-separated)</label>
          <input [(ngModel)]="recipientsRaw" placeholder="1, 2, 3"></div>
        <div class="field"><label>Title</label>
          <input [(ngModel)]="broadcastTitle" placeholder="Maintenance window tonight"></div>
        <div class="field"><label>Message</label>
          <textarea [(ngModel)]="broadcastBody" rows="3" placeholder="ParkEase will be undergoing scheduled maintenance..."></textarea></div>
        <button class="btn btn-primary" (click)="broadcast()">Send Broadcast →</button>
      </div>
    </div>
  `,
  styles: [`
    :host { display: block; background: #fafafa; min-height: 100vh; }
    .kpis { display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px; }
    .kpi { background: var(--surface); padding: 28px; border: 1px solid var(--border); border-radius: var(--r-lg); }
    .kpi-dark { background: var(--ink); color: var(--surface); border-color: var(--ink); }
    .accent { color: var(--accent); }
    .kpi .eyebrow { display: block; margin-bottom: 16px; }
    .kpi-num { font-family: var(--font-display); font-size: 2.6rem; font-weight: 700; line-height: 1; letter-spacing: -0.03em; margin-bottom: 8px; }
    .kpi-dark .small { color: var(--accent); }
    .small { font-size: 0.85rem; }
    .muted { color: var(--ink-muted); }
    .grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 24px; }
    .city-row { display: grid; grid-template-columns: 140px 1fr 50px; gap: 12px; align-items: center; padding: 8px 0; }
    .city-name { font-weight: 500; font-size: 0.92rem; }
    .city-bar { height: 8px; background: rgba(0,0,0,0.06); border-radius: 4px; overflow: hidden; }
    .city-fill { height: 100%; background: var(--accent-warm); border-radius: 4px; }
    .status-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 16px; }
    .status-item { padding: 20px; background: rgba(0,0,0,0.03); border-radius: var(--r-md); display: flex; flex-direction: column; gap: 8px; align-items: flex-start; }
    .status-num { font-family: var(--font-display); font-size: 2rem; font-weight: 700; line-height: 1; }
    .broadcast-card textarea { resize: vertical; }
    @media (max-width: 900px) { .kpis { grid-template-columns: repeat(2, 1fr); } .grid-2 { grid-template-columns: 1fr; } }
  `]
})
export class AdminAnalyticsComponent implements OnInit {
  private analytics = inject(AnalyticsService);
  private lotSvc = inject(LotService);
  private bkSvc = inject(BookingService);
  private paySvc = inject(PaymentService);
  private notifSvc = inject(NotificationService);

  lots = signal<ParkingLot[]>([]);
  bookings = signal<Booking[]>([]);
  payments = signal<Payment[]>([]);

  recipientsRaw = '';
  broadcastTitle = '';
  broadcastBody = '';
  broadcastMsg = signal<string | null>(null);
  broadcastErr = signal<string | null>(null);

  totalRevenue = () => this.payments().filter(p => p.status === 'PAID').reduce((s, p) => s + p.amount, 0);
  paidCount = () => this.payments().filter(p => p.status === 'PAID').length;
  openLots = () => this.lots().filter(l => l.isOpen).length;
  completedBookings = () => this.bookings().filter(b => b.status === 'COMPLETED').length;
  successRate = () => {
    const total = this.bookings().length;
    if (!total) return 0;
    return (this.completedBookings() / total) * 100;
  };
  count(status: string) { return this.bookings().filter(b => b.status === status).length; }

  byCity = () => {
    const map = new Map<string, number>();
    for (const lot of this.lots()) {
      map.set(lot.city, (map.get(lot.city) || 0) + 1);
    }
    return Array.from(map.entries())
      .map(([city, count]) => ({ city, count }))
      .sort((a, b) => b.count - a.count);
  };
  maxCityCount = () => Math.max(1, ...this.byCity().map(e => e.count));

  ngOnInit() {
    this.lotSvc.getAll().subscribe(l => this.lots.set(l));
    this.bkSvc.getAll().subscribe(b => this.bookings.set(b));
    this.paySvc.getAll().subscribe(p => this.payments.set(p));
  }

  broadcast() {
    const ids = this.recipientsRaw.split(',').map(s => Number(s.trim())).filter(Boolean);
    if (ids.length === 0 || !this.broadcastTitle || !this.broadcastBody) {
      this.broadcastErr.set('Please provide recipient IDs, title, and message.');
      return;
    }
    this.notifSvc.sendBulk({ recipients: ids, title: this.broadcastTitle, message: this.broadcastBody }).subscribe({
      next: () => {
        this.broadcastMsg.set(`Broadcast sent to ${ids.length} user(s).`);
        this.broadcastErr.set(null);
        this.broadcastTitle = '';
        this.broadcastBody = '';
        this.recipientsRaw = '';
      },
      error: (e) => this.broadcastErr.set(e.error?.error || 'Broadcast failed')
    });
  }
}
