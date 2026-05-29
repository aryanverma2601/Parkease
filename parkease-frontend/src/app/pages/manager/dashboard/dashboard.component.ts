import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { NavbarComponent } from '../../../shared/components/navbar.component';
import { LotService } from '../../../core/services/lot.service';
import { BookingService } from '../../../core/services/booking.service';
import { AuthService } from '../../../core/services/auth.service';
import { ParkingLot, Booking } from '../../../core/models';

@Component({
  selector: 'app-manager-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink, NavbarComponent],
  template: `
    <app-navbar></app-navbar>
    <div class="container" style="padding: 48px 24px;">
      <div class="hero-row">
        <div>
          <span class="eyebrow">MANAGER · DASHBOARD</span>
          <h1 class="display-2 mt-2">Hello, {{ firstName() }}.</h1>
          <p class="muted mt-2">Here's the state of your parking operations.</p>
        </div>
        <a routerLink="/manager/lots" class="btn btn-accent">+ New Lot</a>
      </div>

      <div class="stats-grid mt-8">
        <div class="stat-card">
          <span class="eyebrow">LOTS</span>
          <div class="stat-num">{{ lots().length }}</div>
          <span class="muted small">{{ approved().length }} approved · {{ pending().length }} pending</span>
        </div>
        <div class="stat-card">
          <span class="eyebrow">SPOTS</span>
          <div class="stat-num">{{ totalSpots() }}</div>
          <span class="muted small">{{ availableSpots() }} available now</span>
        </div>
        <div class="stat-card">
          <span class="eyebrow">ACTIVE BOOKINGS</span>
          <div class="stat-num">{{ activeBookings().length }}</div>
          <span class="muted small">{{ reservedBookings().length }} reserved</span>
        </div>
        <div class="stat-card accent-card">
          <span class="eyebrow">OCCUPANCY</span>
          <div class="stat-num">{{ occupancyRate() }}%</div>
          <span class="small">Live across all lots</span>
        </div>
      </div>

      <div class="grid-2 mt-8">
        <div class="card">
          <div class="flex justify-between items-center mb-4">
            <h2 class="heading-md">Your Lots</h2>
            <a routerLink="/manager/lots" class="link-arrow">Manage →</a>
          </div>
          @if (lots().length === 0) {
            <p class="muted">You haven't registered any lots yet.</p>
          }
          @for (lot of lots().slice(0, 5); track lot.lotId) {
            <div class="lot-row">
              <div>
                <strong>{{ lot.name }}</strong>
                <div class="muted small">{{ lot.city }} · {{ lot.totalSpots }} spots</div>
              </div>
              <div class="flex gap-2 items-center">
                @if (!lot.isApproved) { <span class="badge badge-warning">PENDING</span> }
                @else if (lot.isOpen) { <span class="badge badge-success">OPEN</span> }
                @else { <span class="badge badge-danger">CLOSED</span> }
              </div>
            </div>
          }
        </div>

        <div class="card">
          <div class="flex justify-between items-center mb-4">
            <h2 class="heading-md">Recent Bookings</h2>
            <a routerLink="/manager/bookings" class="link-arrow">View all →</a>
          </div>
          @if (recentBookings().length === 0) {
            <p class="muted">No bookings yet.</p>
          }
          @for (b of recentBookings(); track b.bookingId) {
            <div class="bk-row">
              <div>
                <strong>#{{ b.bookingId }} · Spot {{ b.spotId }}</strong>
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
    .small { font-size: 0.88rem; }
    .stats-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px; }
    .stat-card { background: var(--surface); padding: 24px; border-radius: var(--r-lg); border: 1px solid var(--border); }
    .stat-card .eyebrow { display: block; margin-bottom: 16px; }
    .stat-card.accent-card { background: var(--ink); color: var(--surface); border-color: var(--ink); }
    .accent-card .small { color: var(--accent); }
    .stat-num { font-family: var(--font-display); font-size: 3rem; font-weight: 700; line-height: 1; letter-spacing: -0.03em; margin-bottom: 6px; }
    .grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 24px; }
    .lot-row, .bk-row { padding: 14px 0; border-bottom: 1px solid var(--border); display: flex; justify-content: space-between; align-items: center; }
    .lot-row:last-child, .bk-row:last-child { border-bottom: none; padding-bottom: 0; }
    .link-arrow { color: var(--ink-muted); font-size: 0.85rem; }
    .link-arrow:hover { color: var(--ink); }
    @media (max-width: 900px) {
      .stats-grid { grid-template-columns: repeat(2, 1fr); }
      .grid-2 { grid-template-columns: 1fr; }
    }
  `]
})
export class ManagerDashboardComponent implements OnInit {
  private lotService = inject(LotService);
  private bookingService = inject(BookingService);
  private auth = inject(AuthService);

  lots = signal<ParkingLot[]>([]);
  bookings = signal<Booking[]>([]);

  user = computed(() => this.auth.currentUser());
  firstName = computed(() => this.user()?.fullName?.split(' ')[0] ?? '');
  approved = computed(() => this.lots().filter(l => l.isApproved));
  pending = computed(() => this.lots().filter(l => !l.isApproved));
  totalSpots = computed(() => this.lots().reduce((s, l) => s + (l.totalSpots || 0), 0));
  availableSpots = computed(() => this.lots().reduce((s, l) => s + (l.availableSpots || 0), 0));
  activeBookings = computed(() => this.bookings().filter(b => b.status === 'ACTIVE'));
  reservedBookings = computed(() => this.bookings().filter(b => b.status === 'RESERVED'));
  recentBookings = computed(() => [...this.bookings()].sort((a, b) => (b.bookingId || 0) - (a.bookingId || 0)).slice(0, 5));
  occupancyRate = computed(() => {
    const total = this.totalSpots();
    if (!total) return 0;
    const occupied = total - this.availableSpots();
    return Math.round((occupied / total) * 100);
  });

  ngOnInit() {
    const id = this.user()?.userId;
    if (!id) return;
    this.lotService.getByManager(id).subscribe(lots => {
      this.lots.set(lots);
      // Aggregate bookings across all lots
      lots.forEach(lot => {
        this.bookingService.getByLot(lot.lotId!).subscribe(bs => {
          this.bookings.update(curr => [...curr, ...bs]);
        });
      });
    });
  }

  badgeFor(status: string | undefined): string {
    return status === 'ACTIVE' ? 'badge-success'
         : status === 'RESERVED' ? 'badge-info'
         : status === 'COMPLETED' ? 'badge-neutral'
         : 'badge-danger';
  }
}
