import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { NavbarComponent } from '../../../shared/components/navbar.component';
import { SpotService } from '../../../core/services/spot.service';
import { LotService } from '../../../core/services/lot.service';
import { ParkingSpot, ParkingLot } from '../../../core/models';

@Component({
  selector: 'app-lot-spots',
  standalone: true,
  imports: [CommonModule, FormsModule, NavbarComponent],
  template: `
    <app-navbar></app-navbar>
    <div class="container" style="padding: 48px 24px;">
      @if (lot()) {
        <span class="eyebrow">MANAGER · {{ lot()?.name }}</span>
        <h1 class="display-2 mt-2">Manage Spots</h1>
        <p class="muted">{{ configuredCount() }} of {{ totalCapacity() }} bookable spots configured. {{ capacityText() }}</p>

        @if (msg()) { <div class="alert alert-success mt-4">{{ msg() }}</div> }
        @if (err()) { <div class="alert alert-error mt-4">{{ err() }}</div> }
        @if (overCapacity()) {
          <div class="alert alert-error mt-4">This lot has more spot records than its total capacity. Remove extra spots or update the lot capacity.</div>
        }

        <div class="card mt-6">
          <h2 class="heading-md mb-2">Spot Setup</h2>
          <p class="muted small mb-4">Total Spots is the lot capacity. Drivers only see the bookable spots configured here.</p>
          @if (remainingCapacity() > 0) {
            <button class="btn btn-primary mb-4" (click)="createMissingSpots()">Create remaining {{ remainingCapacity() }} spots</button>
          }
          <h3 class="heading-md mb-4">Add Custom Spots</h3>
          <div class="form-grid">
            <div class="field">
              <label>Floor</label>
              <input type="number" [(ngModel)]="bulk.floor" placeholder="1">
            </div>
            <div class="field">
              <label>Prefix</label>
              <input [(ngModel)]="bulk.prefix" placeholder="A">
            </div>
            <div class="field">
              <label>Count</label>
              <input type="number" [(ngModel)]="bulk.count" [max]="remainingCapacity()" placeholder="10">
            </div>
            <div class="field">
              <label>Type</label>
              <select [(ngModel)]="bulk.spotType">
                <option value="STANDARD">Standard</option>
                <option value="COMPACT">Compact</option>
                <option value="LARGE">Large</option>
                <option value="MOTORBIKE">Motorbike</option>
                <option value="EV">EV</option>
              </select>
            </div>
            <div class="field">
              <label>Vehicle Type</label>
              <select [(ngModel)]="bulk.vehicleType">
                <option value="FOUR_WHEELER">Four Wheeler</option>
                <option value="TWO_WHEELER">Two Wheeler</option>
                <option value="HEAVY">Heavy</option>
              </select>
            </div>
            <div class="field">
              <label>Price/hr (₹)</label>
              <input type="number" [(ngModel)]="bulk.pricePerHour" placeholder="50">
            </div>
            <div class="field">
              <label>EV Charging</label>
              <select [(ngModel)]="bulk.isEVCharging">
                <option [ngValue]="false">No</option>
                <option [ngValue]="true">Yes</option>
              </select>
            </div>
            <div class="field">
              <label>Handicapped</label>
              <select [(ngModel)]="bulk.isHandicapped">
                <option [ngValue]="false">No</option>
                <option [ngValue]="true">Yes</option>
              </select>
            </div>
          </div>
          <button class="btn btn-accent mt-4" (click)="addBulk()" [disabled]="remainingCapacity() <= 0">Add {{ safeBulkCount() }} spots</button>
        </div>

        <h2 class="heading-md mt-8 mb-4">All Spots</h2>
        <div class="spots-grid">
          @for (s of spots(); track s.spotId) {
            <div class="spot-tile" [class]="'status-' + s.status?.toLowerCase()">
              <div class="spot-num">{{ s.spotNumber }}</div>
              <div class="muted small">F{{ s.floor }} · {{ s.spotType }}</div>
              <div class="mono small">₹{{ s.pricePerHour }}/hr</div>
              <span class="badge" [class]="badgeFor(s.status)">{{ s.status }}</span>
              <button class="btn btn-ghost btn-sm" (click)="remove(s)" style="margin-top: 8px;">×</button>
            </div>
          }
        </div>
      } @else {
        <div class="card flex items-center gap-3"><div class="spinner"></div> Loading...</div>
      }
    </div>
  `,
  styles: [`
    :host { display: block; background: #fafafa; min-height: 100vh; }
    .form-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; }
    @media (max-width: 768px) { .form-grid { grid-template-columns: repeat(2, 1fr); } }
    .mb-2 { margin-bottom: 8px; }
    .mb-4 { margin-bottom: 16px; }
    .spots-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(140px, 1fr)); gap: 12px; }
    .spot-tile {
      background: var(--surface);
      padding: 16px; border-radius: var(--r-md); border: 1px solid var(--border);
      display: flex; flex-direction: column; gap: 4px; align-items: flex-start;
    }
    .spot-num { font-family: var(--font-display); font-size: 1.5rem; font-weight: 700; }
    .muted { color: var(--ink-muted); }
    .small { font-size: 0.78rem; }
  `]
})
export class LotSpotsComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private spotSvc = inject(SpotService);
  private lotSvc = inject(LotService);

  lot = signal<ParkingLot | null>(null);
  spots = signal<ParkingSpot[]>([]);
  msg = signal<string | null>(null);
  err = signal<string | null>(null);
  configuredCount = computed(() => this.spots().length);
  totalCapacity = computed(() => this.lot()?.totalSpots ?? 0);
  remainingCapacity = computed(() => Math.max(0, this.totalCapacity() - this.configuredCount()));
  overCapacity = computed(() => this.configuredCount() > this.totalCapacity());
  capacityText = computed(() => {
    const remaining = this.remainingCapacity();
    if (this.overCapacity()) return `${this.configuredCount() - this.totalCapacity()} extra spots exist.`;
    if (remaining === 0) return 'Setup complete.';
    return `${remaining} still need to be created.`;
  });

  bulk = {
    floor: 1, prefix: 'A', count: 10,
    spotType: 'STANDARD' as ParkingSpot['spotType'],
    vehicleType: 'FOUR_WHEELER' as ParkingSpot['vehicleType'],
    pricePerHour: 50,
    isEVCharging: false,
    isHandicapped: false
  };

  ngOnInit() {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    this.lotSvc.getById(id).subscribe(l => this.lot.set(l));
    this.refresh(id);
  }

  refresh(lotId?: number) {
    const id = lotId || Number(this.route.snapshot.paramMap.get('id'));
    this.spotSvc.getByLot(id).subscribe(s => this.spots.set(s));
  }

  addBulk() {
    const lotId = Number(this.route.snapshot.paramMap.get('id'));
    const count = this.safeBulkCount();
    if (count <= 0) {
      this.err.set('No remaining capacity. Increase Total Spots or remove extra spots first.');
      return;
    }
    const spots: ParkingSpot[] = [];
    const startIndex = this.spots().length + 1;
    for (let i = 0; i < count; i++) {
      spots.push({
        lotId,
        spotNumber: `${this.bulk.prefix}${startIndex + i}`,
        floor: this.bulk.floor,
        spotType: this.bulk.spotType,
        vehicleType: this.bulk.vehicleType,
        pricePerHour: this.bulk.pricePerHour,
        isEVCharging: this.bulk.isEVCharging,
        isHandicapped: this.bulk.isHandicapped
      });
    }
    this.spotSvc.addBulk(spots).subscribe({
      next: () => { this.msg.set(`Added ${spots.length} spots`); this.refresh(); },
      error: (e) => this.err.set(e.error?.error || 'Bulk add failed')
    });
  }

  createMissingSpots() {
    const count = this.remainingCapacity();
    if (count <= 0) return;
    const previousCount = this.bulk.count;
    this.bulk.count = count;
    this.addBulk();
    this.bulk.count = previousCount;
  }

  safeBulkCount(): number {
    const requested = Math.max(0, Number(this.bulk.count) || 0);
    return Math.min(requested, this.remainingCapacity());
  }

  remove(s: ParkingSpot) {
    if (!confirm(`Remove spot ${s.spotNumber}?`)) return;
    this.spotSvc.delete(s.spotId!).subscribe(() => this.refresh());
  }

  badgeFor(status: string | undefined): string {
    return status === 'AVAILABLE' ? 'badge-success'
         : status === 'RESERVED' ? 'badge-info'
         : status === 'OCCUPIED' ? 'badge-warning'
         : 'badge-neutral';
  }
}
