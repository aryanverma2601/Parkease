import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { NavbarComponent } from '../../../shared/components/navbar.component';
import { AuthService } from '../../../core/services/auth.service';
import { BookingService } from '../../../core/services/booking.service';
import { VehicleService } from '../../../core/services/vehicle.service';
import { Booking, Vehicle } from '../../../core/models';

@Component({
  selector: 'app-driver-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink, NavbarComponent],
  template: `
    <app-navbar></app-navbar>
    <div class="container" style="padding: 48px 24px;">
      <div class="hero-row">
        <div>
          <span class="eyebrow">DRIVER · DASHBOARD</span>
          <h1 class="display-2 mt-2">Hello, {{ firstName() }}.</h1>
          <p class="muted mt-2">Here's what's happening with your parking today.</p>
        </div>
        <a routerLink="/driver/search" class="btn btn-accent">Find Parking →</a>
      </div>

      <!-- Stats -->
      <div class="stats-grid mt-8">
        <div class="stat-card fade-up">
          <span class="eyebrow">ACTIVE</span>
          <div class="stat-num">{{ active().length }}</div>
          <span class="muted small">Bookings in progress</span>
        </div>
        <div class="stat-card fade-up">
          <span class="eyebrow">UPCOMING</span>
          <div class="stat-num">{{ upcoming().length }}</div>
          <span class="muted small">Reserved spots</span>
        </div>
        <div class="stat-card fade-up">
          <span class="eyebrow">TOTAL</span>
          <div class="stat-num">{{ bookings().length }}</div>
          <span class="muted small">Lifetime bookings</span>
        </div>
        <div class="stat-card fade-up">
          <span class="eyebrow">VEHICLES</span>
          <div class="stat-num">{{ vehicles().length }}</div>
          <span class="muted small">Registered to you</span>
        </div>
      </div>

      <!-- Active / Upcoming bookings -->
      <div class="grid-2 mt-8">
        <div class="card">
          <div class="flex justify-between items-center mb-4">
            <h2 class="heading-md">Active & Upcoming</h2>
            <a routerLink="/driver/bookings" class="link-arrow">View all →</a>
          </div>
          @if (activeAndUpcoming().length === 0) {
            <p class="muted">No active bookings.
              <a routerLink="/driver/search" class="link">Find a spot</a>
            </p>
          }
          @for (b of activeAndUpcoming(); track b.bookingId) {
            <div class="booking-row">
              <div>
                <div class="mono small">#{{ b.bookingId }} · {{ b.vehiclePlate }}</div>
                <strong>Spot {{ b.spotId }} · Lot {{ b.lotId }}</strong>
                <div class="muted small">{{ b.startTime | date:'medium' }}</div>
              </div>
              <span class="badge" [class]="badgeFor(b.status)">{{ b.status }}</span>
            </div>
          }
        </div>

        <div class="card">
          <div class="flex justify-between items-center mb-4">
            <h2 class="heading-md">Your Vehicles</h2>
            <a routerLink="/driver/vehicles" class="link-arrow">Manage →</a>
          </div>
          @if (vehicles().length === 0) {
            <p class="muted">No vehicles yet.
              <a routerLink="/driver/vehicles" class="link">Add your first</a>
            </p>
          }
          @for (v of vehicles(); track v.vehicleId) {
            <div class="vehicle-row">
              <div>
                <strong>{{ v.licensePlate }}</strong>
                <div class="muted small">{{ v.make }} {{ v.model }} · {{ v.color }}</div>
              </div>
              <div class="flex gap-2">
                @if (v.isEV || v.EV) { <span class="badge badge-info">EV</span> }
                <span class="badge badge-neutral">{{ v.vehicleType }}</span>
              </div>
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
    .stats-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px; }
    .stat-card { background: var(--surface); padding: 24px; border-radius: var(--r-lg); border: 1px solid var(--border); }
    .stat-card .eyebrow { display: block; margin-bottom: 16px; }
    .stat-num { font-family: var(--font-display); font-size: 3rem; font-weight: 700; line-height: 1; letter-spacing: -0.03em; margin-bottom: 6px; }
    .grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 24px; }
    .booking-row, .vehicle-row { padding: 16px 0; border-bottom: 1px solid var(--border); display: flex; justify-content: space-between; align-items: center; }
    .booking-row:last-child, .vehicle-row:last-child { border-bottom: none; padding-bottom: 0; }
    .booking-row strong, .vehicle-row strong { display: block; margin: 4px 0; }
    .link-arrow { font-size: 0.85rem; color: var(--ink-muted); transition: color 0.15s; }
    .link-arrow:hover { color: var(--ink); }
    .link { color: var(--ink); text-decoration: underline; }
    @media (max-width: 900px) {
      .stats-grid { grid-template-columns: repeat(2, 1fr); }
      .grid-2 { grid-template-columns: 1fr; }
    }
  `]
})
export class DriverDashboardComponent implements OnInit {
  private auth = inject(AuthService);
  private bookingSvc = inject(BookingService);
  private vehicleSvc = inject(VehicleService);

  user = computed(() => this.auth.currentUser());
  firstName = computed(() => this.user()?.fullName?.split(' ')[0] ?? '');

  bookings = signal<Booking[]>([]);
  vehicles = signal<Vehicle[]>([]);

  active = computed(() => this.bookings().filter(b => b.status === 'ACTIVE'));
  upcoming = computed(() => this.bookings().filter(b => b.status === 'RESERVED'));
  activeAndUpcoming = computed(() => [...this.active(), ...this.upcoming()].slice(0, 5));

  ngOnInit() {
    const id = this.user()?.userId;
    if (!id) return;
    this.bookingSvc.getByUser(id).subscribe(b => this.bookings.set(b));
    this.vehicleSvc.getByOwner(id).subscribe(v => this.vehicles.set(v));
  }

  badgeFor(status: string | undefined): string {
    return status === 'ACTIVE' ? 'badge-success'
         : status === 'RESERVED' ? 'badge-info'
         : status === 'COMPLETED' ? 'badge-neutral'
         : 'badge-danger';
  }
}
