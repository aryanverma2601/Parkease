import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { NavbarComponent } from '../../../shared/components/navbar.component';
import { LotService } from '../../../core/services/lot.service';
import { BookingService } from '../../../core/services/booking.service';
import { AuthService } from '../../../core/services/auth.service';
import { Booking, ParkingLot } from '../../../core/models';

@Component({
  selector: 'app-manager-bookings',
  standalone: true,
  imports: [CommonModule, NavbarComponent],
  template: `
    <app-navbar></app-navbar>
    <div class="container" style="padding: 48px 24px;">
      <span class="eyebrow">MANAGER · BOOKINGS</span>
      <h1 class="display-2 mt-2">All Bookings</h1>
      <p class="muted">Across {{ lots().length }} of your lots.</p>

      @if (msg()) { <div class="alert alert-success mt-4">{{ msg() }}</div> }
      @if (err()) { <div class="alert alert-error mt-4">{{ err() }}</div> }

      <div class="filters mt-6">
        <button [class.active]="statusFilter()==='ALL'" (click)="statusFilter.set('ALL')">All ({{ bookings().length }})</button>
        <button [class.active]="statusFilter()==='RESERVED'" (click)="statusFilter.set('RESERVED')">Reserved</button>
        <button [class.active]="statusFilter()==='ACTIVE'" (click)="statusFilter.set('ACTIVE')">Active</button>
        <button [class.active]="statusFilter()==='COMPLETED'" (click)="statusFilter.set('COMPLETED')">Completed</button>
        <button [class.active]="statusFilter()==='CANCELLED'" (click)="statusFilter.set('CANCELLED')">Cancelled</button>
      </div>

      <div class="table-wrap mt-6">
        <table>
          <thead>
            <tr><th>ID</th><th>Lot</th><th>Spot</th><th>Vehicle</th><th>Start</th><th>End</th><th>Amount</th><th>Status</th><th></th></tr>
          </thead>
          <tbody>
            @if (filtered().length === 0) {
              <tr><td colspan="9" class="muted" style="text-align:center; padding: 40px;">No bookings.</td></tr>
            }
            @for (b of filtered(); track b.bookingId) {
              <tr>
                <td class="mono small">#{{ b.bookingId }}</td>
                <td>{{ lotName(b.lotId) }}</td>
                <td>{{ b.spotId }}</td>
                <td class="mono small">{{ b.vehiclePlate }}</td>
                <td class="muted small">{{ b.startTime | date:'short' }}</td>
                <td class="muted small">{{ b.endTime | date:'short' }}</td>
                <td class="mono">@if (b.totalAmount) { ₹{{ b.totalAmount.toFixed(2) }} } @else { - }</td>
                <td><span class="badge" [class]="badgeFor(b.status)">{{ b.status }}</span></td>
                <td>
                  @if (b.status === 'RESERVED' || b.status === 'ACTIVE') {
                    <button class="btn btn-ghost btn-sm" (click)="cancel(b)">Cancel</button>
                  }
                </td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    </div>
  `,
  styles: [`
    :host { display: block; background: #fafafa; min-height: 100vh; }
    .filters { display: flex; gap: 8px; flex-wrap: wrap; }
    .filters button { padding: 8px 16px; border-radius: 999px; border: 1px solid var(--border); background: var(--surface); font-size: 0.88rem; }
    .filters button.active { background: var(--ink); color: var(--surface); border-color: var(--ink); }
    .muted { color: var(--ink-muted); }
    .small { font-size: 0.85rem; }
  `]
})
export class ManagerBookingsComponent implements OnInit {
  private lotSvc = inject(LotService);
  private bkSvc = inject(BookingService);
  private auth = inject(AuthService);

  lots = signal<ParkingLot[]>([]);
  bookings = signal<Booking[]>([]);
  statusFilter = signal<string>('ALL');
  msg = signal<string | null>(null);
  err = signal<string | null>(null);

  filtered = computed(() => {
    const f = this.statusFilter();
    return f === 'ALL' ? this.bookings() : this.bookings().filter(b => b.status === f);
  });

  ngOnInit() {
    this.refresh();
  }

  refresh() {
    const id = this.auth.currentUser()?.userId;
    if (!id) return;
    this.bookings.set([]);
    this.lotSvc.getByManager(id).subscribe(lots => {
      this.lots.set(lots);
      lots.forEach(lot => {
        this.bkSvc.getByLot(lot.lotId!).subscribe(bs => {
          this.bookings.update(curr => [...curr, ...bs]);
        });
      });
    });
  }

  cancel(b: Booking) {
    if (!confirm(`Cancel booking #${b.bookingId}?`)) return;
    this.bkSvc.cancel(b.bookingId!).subscribe({
      next: () => {
        this.err.set(null);
        this.msg.set(`Booking #${b.bookingId} cancelled.`);
        this.refresh();
      },
      error: (e) => {
        this.msg.set(null);
        this.err.set(e.error?.error || 'Cancel failed');
      }
    });
  }

  lotName(lotId: number): string {
    return this.lots().find(l => l.lotId === lotId)?.name || `Lot #${lotId}`;
  }

  badgeFor(status: string | undefined): string {
    return status === 'ACTIVE' ? 'badge-success'
         : status === 'RESERVED' ? 'badge-info'
         : status === 'COMPLETED' ? 'badge-neutral'
         : 'badge-danger';
  }
}
