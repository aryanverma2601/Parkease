import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { NavbarComponent } from '../../../shared/components/navbar.component';
import { LotService } from '../../../core/services/lot.service';
import { AuthService } from '../../../core/services/auth.service';
import { SpotService } from '../../../core/services/spot.service';
import { ParkingLot, ParkingSpot } from '../../../core/models';

@Component({
  selector: 'app-my-lots',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, NavbarComponent],
  template: `
    <app-navbar></app-navbar>
    <div class="container" style="padding: 48px 24px;">
      <div class="flex justify-between items-center" style="flex-wrap:wrap; gap:16px;">
        <div>
          <span class="eyebrow">MANAGER · LOTS</span>
          <h1 class="display-2 mt-2">My Parking Lots</h1>
        </div>
        <button class="btn btn-accent" (click)="showForm.set(!showForm())">
          {{ showForm() ? 'Cancel' : '+ Register Lot' }}
        </button>
      </div>

      @if (msg()) { <div class="alert alert-success mt-4">{{ msg() }}</div> }
      @if (err()) { <div class="alert alert-error mt-4">{{ err() }}</div> }

      @if (showForm()) {
        <div class="card mt-6 fade-up">
          <h2 class="heading-md mb-4">Register a new parking lot</h2>
          <p class="muted small mb-4">Awaits admin approval before becoming visible to drivers. Bookable spots are created automatically from Total Spots.</p>
          <div class="form-grid">
            <div class="field"><label>Lot Name *</label><input [(ngModel)]="form.name" placeholder="Central Mall Parking"></div>
            <div class="field"><label>City *</label><input [(ngModel)]="form.city" placeholder="Mathura"></div>
            <div class="field" style="grid-column: span 2"><label>Address *</label><input [(ngModel)]="form.address" placeholder="MG Road, Block A"></div>
            <div class="field"><label>Latitude</label><input type="number" [(ngModel)]="form.latitude" placeholder="27.4924"></div>
            <div class="field"><label>Longitude</label><input type="number" [(ngModel)]="form.longitude" placeholder="77.6737"></div>
            <div class="field"><label>Total Spots *</label><input type="number" [(ngModel)]="form.totalSpots" placeholder="50"></div>
            <div class="field"><label>Image URL</label><input [(ngModel)]="form.imageUrl" placeholder="https://..."></div>
            <div class="field"><label>Open Time</label><input type="time" [(ngModel)]="form.openTime"></div>
            <div class="field"><label>Close Time</label><input type="time" [(ngModel)]="form.closeTime"></div>
          </div>
          <button class="btn btn-primary mt-4" (click)="register()">Submit for approval →</button>
        </div>
      }

      <div class="lots-grid mt-6">
        @if (lots().length === 0) { <div class="card"><strong>No lots yet.</strong></div> }
        @for (lot of lots(); track lot.lotId) {
          <div class="lot-card">
            <div class="flex justify-between items-start">
              <div>
                <strong class="lot-name">{{ lot.name }}</strong>
                <div class="muted small">{{ lot.address }}, {{ lot.city }}</div>
              </div>
              <div class="flex gap-2">
                @if (!lot.isApproved) { <span class="badge badge-warning">PENDING</span> }
                @else if (lot.isOpen) { <span class="badge badge-success">OPEN</span> }
                @else { <span class="badge badge-danger">CLOSED</span> }
              </div>
            </div>
            <div class="lot-stats mt-4">
              <div><div class="num">{{ lot.totalSpots }}</div><span class="mono small muted">SPOTS</span></div>
              <div><div class="num">{{ lot.availableSpots ?? 0 }}</div><span class="mono small muted">AVAILABLE</span></div>
            </div>
            <div class="lot-actions mt-4">
              <a [routerLink]="['/manager/lots', lot.lotId, 'spots']" class="btn btn-primary btn-sm">Manage spots →</a>
              @if (lot.isApproved) {
                <button class="btn btn-ghost btn-sm" (click)="toggle(lot)">
                  {{ lot.isOpen ? 'Close' : 'Open' }}
                </button>
              }
              <button class="btn btn-ghost btn-sm" (click)="remove(lot)">Delete</button>
            </div>
          </div>
        }
      </div>
    </div>
  `,
  styles: [`
    :host { display: block; background: #fafafa; min-height: 100vh; }
    .form-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 12px; }
    @media (max-width: 768px) { .form-grid { grid-template-columns: 1fr; } }
    .lots-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(340px, 1fr)); gap: 16px; }
    .lot-card { background: var(--surface); padding: 24px; border: 1px solid var(--border); border-radius: var(--r-lg); }
    .lot-name { font-size: 1.15rem; }
    .muted { color: var(--ink-muted); }
    .small { font-size: 0.85rem; }
    .lot-stats { display: flex; gap: 24px; padding: 16px 0; border-top: 1px solid var(--border); border-bottom: 1px solid var(--border); }
    .num { font-family: var(--font-display); font-size: 1.8rem; font-weight: 700; line-height: 1; }
    .lot-actions { display: flex; gap: 8px; flex-wrap: wrap; }
  `]
})
export class MyLotsComponent implements OnInit {
  private lotSvc = inject(LotService);
  private spotSvc = inject(SpotService);
  private auth = inject(AuthService);
  private router = inject(Router);

  lots = signal<ParkingLot[]>([]);
  showForm = signal(false);
  msg = signal<string | null>(null);
  err = signal<string | null>(null);

  form: any = {
    name: '', city: '', address: '', latitude: null, longitude: null,
    totalSpots: 50, imageUrl: '', openTime: '06:00', closeTime: '23:00'
  };

  ngOnInit() { this.refresh(); }

  refresh() {
    const id = this.auth.currentUser()?.userId;
    if (!id) return;
    this.lotSvc.getByManager(id).subscribe(l => this.lots.set(l));
  }

  register() {
    const id = this.auth.currentUser()?.userId;
    if (!id || !this.form.name || !this.form.city || !this.form.address) {
      this.err.set('Please fill in all required fields.');
      return;
    }
    const lot: ParkingLot = { ...this.form, managerId: id };
    this.lotSvc.create(lot).subscribe({
      next: (created) => {
        const createdSpots = this.defaultSpotsFor(created);
        this.err.set(null);
        if (!created.lotId || createdSpots.length === 0) {
          this.finishRegistration('Lot submitted for admin approval.');
          return;
        }
        this.spotSvc.addBulk(createdSpots).subscribe({
          next: () => this.finishRegistration(`Lot submitted for admin approval. Created ${createdSpots.length} bookable spots.`),
          error: () => this.finishRegistration('Lot submitted, but spots could not be created automatically. Open Manage spots to add them.')
        });
      },
      error: (e) => this.err.set(e.error?.error || 'Failed to register')
    });
  }

  private defaultSpotsFor(lot: ParkingLot): ParkingSpot[] {
    const count = Math.max(0, Number(lot.totalSpots) || 0);
    return Array.from({ length: count }, (_, index) => ({
      lotId: lot.lotId!,
      spotNumber: `A${index + 1}`,
      floor: 1,
      spotType: 'STANDARD',
      vehicleType: 'FOUR_WHEELER',
      pricePerHour: 50,
      isEVCharging: false,
      isHandicapped: false
    }));
  }

  private finishRegistration(message: string) {
    this.msg.set(message);
    this.showForm.set(false);
    this.form = { name:'', city:'', address:'', latitude:null, longitude:null, totalSpots:50, imageUrl:'', openTime:'06:00', closeTime:'23:00' };
    this.refresh();
  }

  toggle(lot: ParkingLot) {
    this.lotSvc.toggleOpen(lot.lotId!).subscribe(() => this.refresh());
  }

  remove(lot: ParkingLot) {
    if (!confirm(`Delete ${lot.name}? This cannot be undone.`)) return;
    this.lotSvc.delete(lot.lotId!).subscribe(() => this.refresh());
  }
}
