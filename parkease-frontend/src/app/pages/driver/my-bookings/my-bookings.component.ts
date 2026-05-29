import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { NavbarComponent } from '../../../shared/components/navbar.component';
import { BookingService } from '../../../core/services/booking.service';
import { PaymentService } from '../../../core/services/payment.service';
import { AuthService } from '../../../core/services/auth.service';
import { Booking, Payment } from '../../../core/models';
import { forkJoin } from 'rxjs';
import { Router } from '@angular/router';

@Component({
  selector: 'app-my-bookings',
  standalone: true,
  imports: [CommonModule, NavbarComponent],
  template: `
    <app-navbar></app-navbar>
    <div class="container" style="padding: 48px 24px;">
      <span class="eyebrow">DRIVER · BOOKINGS</span>
      <h1 class="display-2 mt-2">My Bookings</h1>

      @if (msg()) { <div class="alert alert-success mt-4">{{ msg() }}</div> }
      @if (err()) { <div class="alert alert-error mt-4">{{ err() }}</div> }

      <div class="filters mt-6">
        <button [class.active]="filter()==='ALL'" (click)="filter.set('ALL')">All ({{ bookings().length }})</button>
        <button [class.active]="filter()==='RESERVED'" (click)="filter.set('RESERVED')">Reserved</button>
        <button [class.active]="filter()==='ACTIVE'" (click)="filter.set('ACTIVE')">Active</button>
        <button [class.active]="filter()==='COMPLETED'" (click)="filter.set('COMPLETED')">Completed</button>
        <button [class.active]="filter()==='CANCELLED'" (click)="filter.set('CANCELLED')">Cancelled</button>
      </div>

      <div class="bookings-list mt-6">
        @if (filtered().length === 0) {
          <div class="card"><strong>No bookings yet.</strong></div>
        }
        @for (b of filtered(); track b.bookingId) {
          <div class="booking-card fade-up">
            <div class="bk-left">
              <div class="bk-id mono">#{{ b.bookingId }}</div>
              <strong class="bk-title">Spot {{ b.spotId }} · Lot {{ b.lotId }}</strong>
              <div class="muted small mt-2">
                <div>📅 {{ b.startTime | date:'medium' }}</div>
                <div>📍 {{ b.endTime | date:'medium' }}</div>
                <div>🚗 {{ b.vehiclePlate }} ({{ b.vehicleType }})</div>
              </div>
            </div>
            <div class="bk-right">
              <span class="badge" [class]="badgeFor(b.status)">{{ b.status }}</span>
              @if (b.totalAmount) {
                <div class="amount mono">₹{{ b.totalAmount.toFixed(2) }}</div>
              }
              <div class="bk-actions">
                @if (b.status === 'RESERVED') {
                  <button class="btn btn-accent btn-sm" (click)="checkIn(b)">Check In</button>
                  <button class="btn btn-ghost btn-sm" (click)="cancel(b)">Cancel</button>
                }
                @if (b.status === 'ACTIVE') {
                  <button class="btn btn-primary btn-sm" (click)="checkOut(b)">Check Out & Pay</button>
                }
                @if (paidPaymentFor(b)) {
                  <button class="btn btn-ghost btn-sm" (click)="downloadReceipt(b)">PDF Receipt</button>
                }
              </div>
            </div>
          </div>
        }
      </div>
    </div>
  `,
  styles: [`
    :host { display: block; background: #fafafa; min-height: 100vh; }
    .filters { display: flex; gap: 8px; flex-wrap: wrap; }
    .filters button { padding: 8px 16px; border-radius: 999px; border: 1px solid var(--border); background: var(--surface); font-size: 0.88rem; }
    .filters button.active { background: var(--ink); color: var(--surface); border-color: var(--ink); }
    .bookings-list { display: flex; flex-direction: column; gap: 14px; }
    .booking-card {
      background: var(--surface);
      padding: 24px;
      border: 1px solid var(--border);
      border-radius: var(--r-lg);
      display: flex;
      justify-content: space-between;
      gap: 16px;
      flex-wrap: wrap;
    }
    .bk-id { color: var(--ink-muted); font-size: 0.8rem; margin-bottom: 4px; }
    .bk-title { font-size: 1.15rem; }
    .muted { color: var(--ink-muted); }
    .small { font-size: 0.88rem; line-height: 1.7; }
    .bk-right { text-align: right; display: flex; flex-direction: column; gap: 8px; align-items: flex-end; }
    .amount { font-family: var(--font-display); font-size: 1.4rem; font-weight: 600; }
    .bk-actions { display: flex; gap: 8px; }
  `]
})
export class MyBookingsComponent implements OnInit {
  private bookingSvc = inject(BookingService);
  private paymentSvc = inject(PaymentService);
  private auth = inject(AuthService);
  private router = inject(Router);

  bookings = signal<Booking[]>([]);
  payments = signal<Payment[]>([]);
  filter = signal<'ALL' | 'RESERVED' | 'ACTIVE' | 'COMPLETED' | 'CANCELLED'>('ALL');
  msg = signal<string | null>(null);
  err = signal<string | null>(null);

  filtered = () => {
    const f = this.filter();
    return f === 'ALL' ? this.bookings() : this.bookings().filter(b => b.status === f);
  };

  ngOnInit() { this.refresh(); }

  refresh() {
    const id = this.auth.currentUser()?.userId;
    if (!id) return;
    forkJoin({
      bookings: this.bookingSvc.getHistory(id),
      payments: this.paymentSvc.getByUser(id)
    }).subscribe({
      next: ({ bookings, payments }) => {
        this.bookings.set(bookings);
        this.payments.set(payments);
      },
      error: () => this.err.set('Could not load bookings.')
    });
  }

  checkIn(b: Booking) {
    this.bookingSvc.checkIn(b.bookingId!).subscribe({
      next: () => { this.msg.set(`Checked in to spot ${b.spotId}`); this.refresh(); },
      error: (e) => this.err.set(e.error?.error || 'Check-in failed')
    });
  }

  checkOut(b: Booking) {
    this.bookingSvc.checkOut(b.bookingId!).subscribe({
      next: (resp) => {
        this.msg.set(`Checked out. Total: ₹${resp.totalAmount?.toFixed(2)}`);
        this.refresh();
        this.router.navigate(['/driver/payments'], { queryParams: { bookingId: b.bookingId } });
      },
      error: (e) => this.err.set(e.error?.error || 'Check-out failed')
    });
  }

  cancel(b: Booking) {
    if (!confirm('Cancel this booking?')) return;
    this.bookingSvc.cancel(b.bookingId!).subscribe({
      next: () => { this.msg.set('Booking cancelled'); this.refresh(); },
      error: (e) => this.err.set(e.error?.error || 'Cancel failed')
    });
  }

  downloadReceipt(b: Booking) {
    const payment = this.paidPaymentFor(b);
    if (!payment?.paymentId) {
      this.err.set('Pay this booking before downloading a receipt.');
      return;
    }
    this.paymentSvc.receiptPdf(payment.paymentId).subscribe({
      next: (blob) => {
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `parkease-receipt-${payment.paymentId}.pdf`;
        link.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      },
      error: (e) => this.err.set(e.error?.error || 'Could not download receipt')
    });
  }

  paidPaymentFor(b: Booking): Payment | undefined {
    return this.payments().find(p => p.bookingId === b.bookingId && p.status === 'PAID' && !!p.paymentId);
  }

  badgeFor(status: string | undefined): string {
    return status === 'ACTIVE' ? 'badge-success'
         : status === 'RESERVED' ? 'badge-info'
         : status === 'COMPLETED' ? 'badge-neutral'
         : 'badge-danger';
  }
}
