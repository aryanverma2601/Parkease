import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { NavbarComponent } from '../../../shared/components/navbar.component';
import { VehicleService } from '../../../core/services/vehicle.service';
import { AuthService } from '../../../core/services/auth.service';
import { Vehicle } from '../../../core/models';

@Component({
  selector: 'app-my-vehicles',
  standalone: true,
  imports: [CommonModule, FormsModule, NavbarComponent],
  template: `
    <app-navbar></app-navbar>
    <div class="container" style="padding: 48px 24px;">
      <div class="flex justify-between items-center" style="flex-wrap:wrap; gap:16px;">
        <div>
          <span class="eyebrow">DRIVER · VEHICLES</span>
          <h1 class="display-2 mt-2">My Vehicles</h1>
        </div>
        <button class="btn btn-accent" (click)="showForm.set(!showForm())">
          {{ showForm() ? 'Cancel' : '+ Register Vehicle' }}
        </button>
      </div>

      @if (msg()) { <div class="alert alert-success mt-4">{{ msg() }}</div> }
      @if (err()) { <div class="alert alert-error mt-4">{{ err() }}</div> }

      @if (showForm()) {
        <div class="card mt-6 fade-up">
          <h2 class="heading-md mb-4">Register a new vehicle</h2>
          <div class="form-grid">
            <div class="field">
              <label>License Plate</label>
              <input [(ngModel)]="form.licensePlate" placeholder="UP85 AB 1234">
            </div>
            <div class="field">
              <label>Make</label>
              <input [(ngModel)]="form.make" placeholder="Maruti">
            </div>
            <div class="field">
              <label>Model</label>
              <input [(ngModel)]="form.model" placeholder="Swift">
            </div>
            <div class="field">
              <label>Color</label>
              <input [(ngModel)]="form.color" placeholder="Pearl White">
            </div>
            <div class="field">
              <label>Type</label>
              <select [(ngModel)]="form.vehicleType">
                <option value="FOUR_WHEELER">Four Wheeler</option>
                <option value="TWO_WHEELER">Two Wheeler</option>
                <option value="HEAVY">Heavy</option>
              </select>
            </div>
            <div class="field">
              <label>Electric Vehicle?</label>
              <select [(ngModel)]="form.isEV">
                <option [ngValue]="false">No</option>
                <option [ngValue]="true">Yes</option>
              </select>
            </div>
          </div>
          <button class="btn btn-primary mt-4" (click)="register()">Save vehicle →</button>
        </div>
      }

      <div class="vehicles-grid mt-6">
        @if (vehicles().length === 0) {
          <div class="card"><strong>No vehicles registered yet.</strong></div>
        }
        @for (v of vehicles(); track v.vehicleId) {
          <div class="vehicle-card fade-up">
            <div class="plate">{{ v.licensePlate }}</div>
            <div class="muted small mt-2">{{ v.make }} {{ v.model }}</div>
            <div class="muted small">{{ v.color }}</div>
            <div class="badges mt-4">
              <span class="badge badge-neutral">{{ v.vehicleType }}</span>
              @if (v.isEV || v.EV) { <span class="badge badge-info">⚡ EV</span> }
            </div>
            <button class="btn btn-ghost btn-sm mt-4" (click)="remove(v)">Remove</button>
          </div>
        }
      </div>
    </div>
  `,
  styles: [`
    :host { display: block; background: #fafafa; min-height: 100vh; }
    .form-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; }
    @media (max-width: 768px) { .form-grid { grid-template-columns: 1fr; } }
    .vehicles-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 16px; }
    .vehicle-card { background: var(--surface); padding: 24px; border: 1px solid var(--border); border-radius: var(--r-lg); }
    .plate {
      font-family: var(--font-mono);
      font-size: 1.4rem;
      font-weight: 700;
      padding: 12px 16px;
      background: var(--ink);
      color: var(--accent);
      border-radius: 8px;
      letter-spacing: 0.05em;
      text-align: center;
    }
    .muted { color: var(--ink-muted); }
    .small { font-size: 0.9rem; }
    .badges { display: flex; gap: 6px; flex-wrap: wrap; }
  `]
})
export class MyVehiclesComponent implements OnInit {
  private vehicleSvc = inject(VehicleService);
  private auth = inject(AuthService);

  vehicles = signal<Vehicle[]>([]);
  showForm = signal(false);
  msg = signal<string | null>(null);
  err = signal<string | null>(null);

  form: Partial<Vehicle> = {
    licensePlate: '', make: '', model: '', color: '',
    vehicleType: 'FOUR_WHEELER', isEV: false
  };

  ngOnInit() { this.refresh(); }

  refresh() {
    const id = this.auth.currentUser()?.userId;
    if (!id) return;
    this.vehicleSvc.getByOwner(id).subscribe(v => this.vehicles.set(v));
  }

  register() {
    const id = this.auth.currentUser()?.userId;
    if (!id || !this.form.licensePlate) {
      this.err.set('License plate is required');
      return;
    }
    // Backend's Lombok @Data generates isEV() getter → Jackson serializes as "EV"
    const v: any = { ...this.form, ownerId: id, EV: this.form.isEV };
    delete v.isEV;
    this.vehicleSvc.register(v).subscribe({
      next: () => {
        this.msg.set('Vehicle registered!');
        this.err.set(null);
        this.showForm.set(false);
        this.form = { licensePlate: '', make: '', model: '', color: '', vehicleType: 'FOUR_WHEELER', isEV: false };
        this.refresh();
      },
      error: (e) => this.err.set(e.error?.error || 'Failed to register')
    });
  }

  remove(v: Vehicle) {
    if (!confirm(`Remove ${v.licensePlate}?`)) return;
    this.vehicleSvc.delete(v.vehicleId!).subscribe(() => {
      this.msg.set('Vehicle removed');
      this.refresh();
    });
  }
}
