import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { NavbarComponent } from '../../../shared/components/navbar.component';
import { BookingService } from '../../../core/services/booking.service';
import { Booking } from '../../../core/models';

@Component({
  selector: 'app-all-bookings',
  standalone: true,
  imports: [CommonModule, FormsModule, NavbarComponent],
  template: `
    <app-navbar></app-navbar>
    <div class="container" style="padding: 48px 24px;">
      <span class="eyebrow">ADMIN · BOOKINGS</span>
      <h1 class="display-2 mt-2">All Bookings</h1>
      <p class="muted">Platform-wide booking visibility.</p>

      <div class="filters mt-6">
        <button [class.active]="filter()==='ALL'" (click)="filter.set('ALL')">All ({{ bookings().length }})</button>
        <button [class.active]="filter()==='RESERVED'" (click)="filter.set('RESERVED')">Reserved</button>
        <button [class.active]="filter()==='ACTIVE'" (click)="filter.set('ACTIVE')">Active</button>
        <button [class.active]="filter()==='COMPLETED'" (click)="filter.set('COMPLETED')">Completed</button>
        <button [class.active]="filter()==='CANCELLED'" (click)="filter.set('CANCELLED')">Cancelled</button>
        <input class="search" [(ngModel)]="searchQ" placeholder="Search plate, lot, user...">
      </div>

      <div class="table-wrap mt-6">
        <table>
          <thead>
            <tr>
              <th>ID</th><th>User</th><th>Lot/Spot</th><th>Vehicle</th>
              <th>Type</th><th>Start</th><th>End</th><th>Amount</th><th>Status</th>
            </tr>
          </thead>
          <tbody>
            @if (filtered().length === 0) {
              <tr><td colspan="9" class="muted" style="text-align:center; padding: 40px;">No bookings.</td></tr>
            }
            @for (b of filtered(); track b.bookingId) {
              <tr>
                <td class="mono small">#{{ b.bookingId }}</td>
                <td>#{{ b.userId }}</td>
                <td>L{{ b.lotId }} / S{{ b.spotId }}</td>
                <td class="mono small">{{ b.vehiclePlate }}</td>
                <td><span class="badge badge-neutral">{{ b.bookingType }}</span></td>
                <td class="muted small">{{ b.startTime | date:'short' }}</td>
                <td class="muted small">{{ b.endTime | date:'short' }}</td>
                <td class="mono">@if (b.totalAmount) { ₹{{ b.totalAmount.toFixed(2) }} } @else { – }</td>
                <td><span class="badge" [class]="badgeFor(b.status)">{{ b.status }}</span></td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    </div>
  `,
  styles: [`
    :host { display: block; background: #fafafa; min-height: 100vh; }
    .filters { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; }
    .filters button { padding: 8px 16px; border-radius: 999px; border: 1px solid var(--border); background: var(--surface); font-size: 0.88rem; }
    .filters button.active { background: var(--ink); color: var(--surface); border-color: var(--ink); }
    .search { padding: 8px 16px; border-radius: 999px; border: 1px solid var(--border); background: var(--surface); font-size: 0.88rem; min-width: 240px; margin-left: auto; }
    .muted { color: var(--ink-muted); }
    .small { font-size: 0.85rem; }
  `]
})
export class AllBookingsComponent implements OnInit {
  private bkSvc = inject(BookingService);

  bookings = signal<Booking[]>([]);
  filter = signal<string>('ALL');
  searchQ = '';

  filtered = computed(() => {
    let list = this.bookings();
    const f = this.filter();
    if (f !== 'ALL') list = list.filter(b => b.status === f);
    const q = this.searchQ.trim().toLowerCase();
    if (q) {
      list = list.filter(b =>
        (b.vehiclePlate || '').toLowerCase().includes(q) ||
        String(b.lotId).includes(q) ||
        String(b.userId).includes(q) ||
        String(b.bookingId).includes(q)
      );
    }
    return list;
  });

  ngOnInit() {
    this.bkSvc.getAll().subscribe(b => this.bookings.set(b));
  }

  badgeFor(status: string | undefined): string {
    return status === 'ACTIVE' ? 'badge-success'
         : status === 'RESERVED' ? 'badge-info'
         : status === 'COMPLETED' ? 'badge-neutral'
         : 'badge-danger';
  }
}
