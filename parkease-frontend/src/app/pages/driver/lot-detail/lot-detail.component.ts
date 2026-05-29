import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { NavbarComponent } from '../../../shared/components/navbar.component';
import { LotService } from '../../../core/services/lot.service';
import { SpotService } from '../../../core/services/spot.service';
import { BookingService } from '../../../core/services/booking.service';
import { VehicleService } from '../../../core/services/vehicle.service';
import { AuthService } from '../../../core/services/auth.service';
import { ParkingLot, ParkingSpot, Vehicle, Booking } from '../../../core/models';

@Component({
  selector: 'app-lot-detail',
  standalone: true,
  imports: [CommonModule, FormsModule, NavbarComponent],
  template: `
    <app-navbar></app-navbar>
    <div class="container" style="padding: 32px 24px;">
      @if (lot()) {
        <button class="btn btn-ghost btn-sm" (click)="back()">← Back to search</button>

        <div class="lot-header mt-4">
          <div>
            <span class="eyebrow">{{ lot()?.city }}</span>
            <h1 class="display-2 mt-2">{{ lot()?.name }}</h1>
            <p class="muted mt-2">{{ lot()?.address }}</p>
          </div>
          <div class="lot-status">
            <div class="status-num">{{ availableSpots().length }}<span class="muted">/{{ spots().length }}</span></div>
            <span class="mono small muted">SPOTS FREE</span>
          </div>
        </div>

        <div class="filters mt-6">
          <button [class.active]="filter()==='ALL'" (click)="filter.set('ALL')">All ({{ spots().length }})</button>
          <button [class.active]="filter()==='STANDARD'" (click)="filter.set('STANDARD')">Standard</button>
          <button [class.active]="filter()==='COMPACT'" (click)="filter.set('COMPACT')">Compact</button>
          <button [class.active]="filter()==='EV'" (click)="filter.set('EV')">EV / Charging</button>
          <button [class.active]="filter()==='LARGE'" (click)="filter.set('LARGE')">Large</button>
          <button [class.active]="filter()==='MOTORBIKE'" (click)="filter.set('MOTORBIKE')">Motorbike</button>
        </div>

        <div class="spots-grid mt-6">
          @if (spots().length === 0) {
            <div class="empty-spots">
              <strong>No bookable spots configured yet.</strong>
              <span class="muted">The manager needs to create spot records before drivers can reserve this lot.</span>
            </div>
          }
          @for (spot of filteredSpots(); track spot.spotId) {
            <button class="spot"
                    [class]="'spot-' + spot.status?.toLowerCase()"
                    [class.selected]="selectedSpot()?.spotId === spot.spotId"
                    [disabled]="spot.status !== 'AVAILABLE'"
                    (click)="selectSpot(spot)">
              <div class="spot-num">{{ spot.spotNumber }}</div>
              <div class="spot-meta">
                <span>{{ spot.spotType }}</span>
                @if (spot.isEVCharging || spot.EVCharging) { <span>⚡</span> }
                @if (spot.isHandicapped) { <span>♿</span> }
              </div>
              <div class="spot-price mono">₹{{ spot.pricePerHour }}/hr</div>
            </button>
          }
        </div>

        @if (selectedSpot()) {
          <div class="booking-panel fade-up">
            <div class="panel-head">
              <span class="eyebrow">RESERVE SPOT</span>
              <h2 class="heading-lg">Spot {{ selectedSpot()?.spotNumber }} · ₹{{ selectedSpot()?.pricePerHour }}/hr</h2>
            </div>

            @if (error()) { <div class="alert alert-error">{{ error() }}</div> }
            @if (success()) { <div class="alert alert-success">{{ success() }}</div> }

            <div class="grid-3">
              <div class="field">
                <label>Vehicle</label>
                <select [(ngModel)]="vehiclePlate">
                  <option value="">Select a vehicle...</option>
                  @for (v of vehicles(); track v.vehicleId) {
                    <option [value]="v.licensePlate">{{ v.licensePlate }} · {{ v.make }} {{ v.model }}</option>
                  }
                </select>
              </div>
            <div class="field">
              <label>Start time</label>
              <input type="datetime-local" [(ngModel)]="startTime" (ngModelChange)="validateTimeWindow()">
            </div>
            <div class="field">
              <label>End time</label>
              <input type="datetime-local" [(ngModel)]="endTime" (ngModelChange)="validateTimeWindow()">
            </div>
            </div>

            <div class="flex justify-between items-center mt-4">
              <div>
                <span class="mono small muted">ESTIMATED</span>
                <div class="estimate">₹{{ estimate() }}</div>
              </div>
              <div class="flex gap-3">
                <button class="btn btn-ghost" (click)="selectedSpot.set(null)">Cancel</button>
                <button class="btn btn-accent" (click)="book()" [disabled]="booking()">
                  @if (booking()) { <span class="spinner"></span> }
                  @else { Confirm Booking → }
                </button>
              </div>
            </div>
          </div>
        }
      } @else {
        <div class="card flex items-center gap-3"><div class="spinner"></div> Loading lot...</div>
      }
    </div>
  `,
  styles: [`
    :host { display: block; background: #fafafa; min-height: 100vh; }
    .lot-header { display: flex; justify-content: space-between; align-items: end; flex-wrap: wrap; gap: 16px; }
    .muted { color: var(--ink-muted); }
    .small { font-size: 0.85rem; }
    .lot-status {
      background: var(--ink); color: var(--surface);
      padding: 20px 32px; border-radius: var(--r-lg);
      text-align: center;
    }
    .status-num { font-family: var(--font-display); font-size: 3rem; font-weight: 700; line-height: 1; }
    .status-num .muted { color: var(--ink-soft); font-weight: 400; }

    .filters { display: flex; gap: 8px; flex-wrap: wrap; }
    .filters button {
      padding: 8px 16px; border-radius: 999px;
      border: 1px solid var(--border); background: var(--surface);
      font-size: 0.88rem; transition: all 0.15s;
    }
    .filters button.active { background: var(--ink); color: var(--surface); border-color: var(--ink); }

    .spots-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));
      gap: 12px;
    }
    .empty-spots {
      grid-column: 1 / -1;
      display: grid;
      gap: 8px;
      padding: 24px;
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: var(--r-md);
    }
    .spot {
      padding: 16px;
      border-radius: var(--r-md);
      border: 2px solid var(--border);
      background: var(--surface);
      transition: all 0.15s;
      text-align: left;
    }
    .spot-available { cursor: pointer; }
    .spot-available:hover { border-color: var(--ink); transform: translateY(-2px); }
    .spot-reserved, .spot-occupied { opacity: 0.4; cursor: not-allowed; background: rgba(0,0,0,0.03); }
    .spot.selected { border-color: var(--accent); background: rgba(232, 255, 74, 0.1); }
    .spot-num { font-family: var(--font-display); font-size: 1.5rem; font-weight: 700; }
    .spot-meta { font-size: 0.75rem; color: var(--ink-muted); display: flex; gap: 6px; margin: 6px 0; }
    .spot-price { font-size: 0.85rem; font-weight: 500; }

    .booking-panel {
      margin-top: 32px;
      padding: 32px;
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: var(--r-xl);
      box-shadow: 0 12px 40px rgba(0,0,0,0.06);
    }
    .panel-head { margin-bottom: 24px; }
    .grid-3 { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; }
    .estimate { font-family: var(--font-display); font-size: 2rem; font-weight: 700; line-height: 1; }
    @media (max-width: 768px) { .grid-3 { grid-template-columns: 1fr; } }
  `]
})
export class LotDetailComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private lotService = inject(LotService);
  private spotService = inject(SpotService);
  private bookingService = inject(BookingService);
  private vehicleService = inject(VehicleService);
  private authService = inject(AuthService);

  lot = signal<ParkingLot | null>(null);
  spots = signal<ParkingSpot[]>([]);
  vehicles = signal<Vehicle[]>([]);
  selectedSpot = signal<ParkingSpot | null>(null);
  filter = signal<string>('ALL');
  booking = signal(false);
  error = signal<string | null>(null);
  success = signal<string | null>(null);

  vehiclePlate = '';
  startTime = '';
  endTime = '';

  filteredSpots = computed(() => {
    const f = this.filter();
    if (f === 'ALL') return this.spots();
    if (f === 'EV') {
      return this.spots().filter(s => s.spotType === 'EV' || s.isEVCharging || s.EVCharging);
    }
    return this.spots().filter(s => s.spotType === f);
  });

  availableSpots = computed(() => this.spots().filter(s => s.status === 'AVAILABLE'));

  estimate() {
    if (!this.selectedSpot() || !this.startTime || !this.endTime) return '0.00';
    const ms = new Date(this.endTime).getTime() - new Date(this.startTime).getTime();
    if (Number.isNaN(ms) || ms <= 0) return '0.00';
    const hrs = Math.max(1, ms / (1000 * 60 * 60));
    return (hrs * (this.selectedSpot()?.pricePerHour || 0)).toFixed(2);
  }

  ngOnInit() {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    if (!id) return;
    this.lotService.getById(id).subscribe(l => this.lot.set(l));
    this.spotService.getByLot(id).subscribe(s => this.spots.set(s));
    const userId = this.authService.currentUser()?.userId;
    if (userId) this.vehicleService.getByOwner(userId).subscribe(v => this.vehicles.set(v));

    // Default times: now + 30min to now + 90min
    const now = new Date();
    const start = new Date(now.getTime() + 30 * 60000);
    const end = new Date(now.getTime() + 90 * 60000);
    this.startTime = this.toLocalDt(start);
    this.endTime = this.toLocalDt(end);
  }

  private toLocalDt(d: Date): string {
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }

  selectSpot(s: ParkingSpot) {
    if (s.status !== 'AVAILABLE') return;
    this.selectedSpot.set(s);
    this.error.set(null);
    this.success.set(null);
  }

  back() { this.router.navigate(['/driver/search']); }

  book() {
    const userId = this.authService.currentUser()?.userId;
    const spot = this.selectedSpot();
    const lot = this.lot();
    if (!userId || !spot || !lot || !this.vehiclePlate) {
      this.error.set('Please select a vehicle and time window.');
      return;
    }
    if (!this.isValidTimeWindow()) {
      this.error.set('End time must be after start time.');
      return;
    }
    this.booking.set(true);
    const payload: Booking = {
      userId,
      lotId: lot.lotId!,
      spotId: spot.spotId!,
      vehiclePlate: this.vehiclePlate,
      vehicleType: spot.vehicleType,
      bookingType: 'PRE_BOOKING',
      startTime: this.startTime,
      endTime: this.endTime
    };
    this.bookingService.create(payload).subscribe({
      next: (b) => {
        this.booking.set(false);
        this.success.set(`Booking #${b.bookingId} confirmed! Spot ${spot.spotNumber} reserved.`);
        setTimeout(() => this.router.navigate(['/driver/bookings']), 1500);
      },
      error: (err) => {
        this.booking.set(false);
        this.error.set(err.error?.error || 'Booking failed.');
      }
    });
  }

  validateTimeWindow() {
    if (this.startTime && this.endTime && !this.isValidTimeWindow()) {
      this.error.set('End time must be after start time.');
      return;
    }
    if (this.error() === 'End time must be after start time.') {
      this.error.set(null);
    }
  }

  private isValidTimeWindow(): boolean {
    return new Date(this.endTime).getTime() > new Date(this.startTime).getTime();
  }
}
