import { Component, NgZone, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { NavbarComponent } from '../../../shared/components/navbar.component';
import { GatewayOrderResponse, PaymentService } from '../../../core/services/payment.service';
import { BookingService } from '../../../core/services/booking.service';
import { AuthService } from '../../../core/services/auth.service';
import { Payment, Booking } from '../../../core/models';
import { forkJoin } from 'rxjs';
import { ActivatedRoute } from '@angular/router';

@Component({
  selector: 'app-payments',
  standalone: true,
  imports: [CommonModule, FormsModule, NavbarComponent],
  template: `
    <app-navbar></app-navbar>
    <div class="container" style="padding: 48px 24px;">
      <span class="eyebrow">DRIVER · PAYMENTS</span>
      <h1 class="display-2 mt-2">Payments & Receipts</h1>

      @if (msg()) { <div class="alert alert-success mt-4">{{ msg() }}</div> }
      @if (err()) { <div class="alert alert-error mt-4">{{ err() }}</div> }

      <!-- Pay for unpaid bookings -->
      @if (unpaidBookings().length > 0) {
        <div class="card mt-6">
          <h2 class="heading-md mb-4">Pending Payments</h2>
          @for (b of unpaidBookings(); track b.bookingId) {
            <div class="pay-row" [class.highlight]="b.bookingId === selectedBookingId()">
              <div>
                <strong>Booking #{{ b.bookingId }}</strong>
                <div class="muted small">Spot {{ b.spotId }} · {{ b.startTime | date:'short' }}</div>
              </div>
              <div class="amount mono">₹{{ (b.totalAmount || 0).toFixed(2) }}</div>
              <select [(ngModel)]="modeMap[b.bookingId!]">
                <option value="UPI">UPI</option>
                <option value="CARD">Card</option>
                <option value="WALLET">Wallet</option>
                <option value="CASH">Cash</option>
              </select>
              <button class="btn btn-accent btn-sm" (click)="pay(b)" [disabled]="payingBookingId() === b.bookingId">
                @if (payingBookingId() === b.bookingId) { <span class="spinner"></span> }
                @else { Pay Now }
              </button>
            </div>
          }
        </div>
      }

      <h2 class="heading-md mt-8 mb-4">Transaction History</h2>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>TXN</th><th>Booking</th><th>Amount</th><th>Mode</th><th>Status</th><th>Date</th><th></th>
            </tr>
          </thead>
          <tbody>
            @if (payments().length === 0) {
              <tr><td colspan="7" class="muted" style="text-align:center; padding: 40px;">No payments yet.</td></tr>
            }
            @for (p of payments(); track p.paymentId) {
              <tr>
                <td class="mono small">{{ p.transactionId || ('#' + p.paymentId) }}</td>
                <td>#{{ p.bookingId }}</td>
                <td class="mono">₹{{ p.amount.toFixed(2) }}</td>
                <td><span class="badge badge-neutral">{{ p.mode }}</span></td>
                <td><span class="badge" [class]="badgeFor(p.status)">{{ p.status }}</span></td>
                <td class="muted small">{{ p.paidAt | date:'short' }}</td>
                <td>
                  @if (p.status === 'PAID') {
                    <button class="btn btn-ghost btn-sm" (click)="downloadReceipt(p)">PDF Receipt</button>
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
    .pay-row { display: grid; grid-template-columns: 2fr 1fr 1fr auto; gap: 12px; align-items: center; padding: 14px 0; border-bottom: 1px solid var(--border); }
    .pay-row.highlight { margin: 0 -12px; padding: 14px 12px; border-radius: var(--r-sm); background: rgba(232, 255, 74, 0.18); }
    .pay-row:last-child { border-bottom: none; }
    .amount { font-family: var(--font-display); font-size: 1.3rem; font-weight: 600; }
    .muted { color: var(--ink-muted); }
    .small { font-size: 0.85rem; }
  `]
})
export class PaymentsComponent implements OnInit {
  private payService = inject(PaymentService);
  private bookingService = inject(BookingService);
  private auth = inject(AuthService);
  private zone = inject(NgZone);
  private route = inject(ActivatedRoute);

  payments = signal<Payment[]>([]);
  bookings = signal<Booking[]>([]);
  unpaidBookings = signal<Booking[]>([]);
  msg = signal<string | null>(null);
  err = signal<string | null>(null);
  payingBookingId = signal<number | null>(null);
  selectedBookingId = signal<number | null>(null);

  modeMap: Record<number, 'CARD' | 'UPI' | 'WALLET' | 'CASH'> = {};

  ngOnInit() {
    const bookingId = Number(this.route.snapshot.queryParamMap.get('bookingId'));
    this.selectedBookingId.set(Number.isFinite(bookingId) && bookingId > 0 ? bookingId : null);
    if (this.selectedBookingId()) {
      this.msg.set('Complete this payment to finish checkout.');
    }
    this.refresh();
  }

  refresh() {
    const id = this.auth.currentUser()?.userId;
    if (!id) return;
    forkJoin({
      payments: this.payService.getByUser(id),
      bookings: this.bookingService.getByUser(id)
    }).subscribe(({ payments, bookings }) => {
      this.payments.set(payments);
      this.bookings.set(bookings);
      const paidBookingIds = new Set(
        payments.filter(p => p.status === 'PAID').map(p => p.bookingId)
      );
      const selectedId = this.selectedBookingId();
      const unpaid = bookings.filter(x =>
        x.status === 'COMPLETED' && x.totalAmount && x.totalAmount > 0 && !paidBookingIds.has(x.bookingId!)
      ).sort((a, b) => {
        if (a.bookingId === selectedId) return -1;
        if (b.bookingId === selectedId) return 1;
        return 0;
      });
      this.unpaidBookings.set(unpaid);
      unpaid.forEach(u => this.modeMap[u.bookingId!] = 'UPI');
    });
  }

  pay(b: Booking) {
    const userId = this.auth.currentUser()?.userId;
    if (!userId) return;
    this.msg.set(null);
    this.err.set(null);
    this.payingBookingId.set(b.bookingId!);

    const payment: Payment = {
      bookingId: b.bookingId!,
      userId,
      amount: b.totalAmount || 0,
      mode: this.modeMap[b.bookingId!] || 'UPI',
      description: `Parking fee for booking #${b.bookingId}`
    };

    if (payment.mode === 'CASH') {
      this.processCashPayment(payment);
      return;
    }

    this.payService.createGatewayOrder(payment).subscribe({
      next: (order) => this.openRazorpay(order, payment.mode),
      error: (e) => {
        this.payingBookingId.set(null);
        this.err.set(e.error?.error || 'Could not start payment gateway');
      }
    });
  }

  private processCashPayment(payment: Payment) {
    this.payService.process(payment).subscribe({
      next: () => {
        this.payingBookingId.set(null);
        this.msg.set('Payment successful!');
        this.refresh();
      },
      error: (e) => {
        this.payingBookingId.set(null);
        this.err.set(e.error?.error || 'Payment failed');
      }
    });
  }

  private async openRazorpay(order: GatewayOrderResponse, mode: Payment['mode']) {
    try {
      await this.loadRazorpayScript();
      const user = this.auth.currentUser();
      const Razorpay = (window as any).Razorpay;
      const options = {
        key: order.keyId,
        amount: order.amount,
        currency: order.currency,
        name: order.name,
        description: order.description || 'Parking fee',
        order_id: order.orderId,
        method: this.razorpayMethodOptions(mode),
        prefill: {
          name: user?.fullName || '',
          email: user?.email || '',
          contact: user?.phone || ''
        },
        handler: (response: any) => {
          this.zone.run(() => this.verifyGatewayPayment(order.localPaymentId, response));
        },
        modal: {
          ondismiss: () => {
            this.zone.run(() => {
              this.payingBookingId.set(null);
              this.err.set('Payment cancelled.');
            });
          }
        }
      };
      new Razorpay(options).open();
    } catch {
      this.payingBookingId.set(null);
      this.err.set('Could not load Razorpay Checkout.');
    }
  }

  private verifyGatewayPayment(localPaymentId: number, response: any) {
    this.payService.verifyGatewayPayment({
      localPaymentId: String(localPaymentId),
      razorpay_order_id: response.razorpay_order_id,
      razorpay_payment_id: response.razorpay_payment_id,
      razorpay_signature: response.razorpay_signature
    }).subscribe({
      next: () => {
        this.payingBookingId.set(null);
        this.msg.set('Payment successful!');
        this.refresh();
      },
      error: (e) => {
        this.payingBookingId.set(null);
        this.err.set(e.error?.error || 'Payment verification failed');
      }
    });
  }

  private razorpayMethodOptions(mode: Payment['mode']) {
    return {
      upi: mode === 'UPI',
      card: mode === 'CARD',
      wallet: mode === 'WALLET',
      netbanking: false
    };
  }

  private loadRazorpayScript(): Promise<void> {
    if ((window as any).Razorpay) return Promise.resolve();
    return new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.onload = () => resolve();
      script.onerror = () => reject();
      document.body.appendChild(script);
    });
  }

  downloadReceipt(p: Payment) {
    if (p.status !== 'PAID' || !p.paymentId) {
      this.err.set('Receipt is available only after successful payment.');
      return;
    }
    this.payService.receiptPdf(p.paymentId!).subscribe({
      next: (blob) => {
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `parkease-receipt-${p.paymentId}.pdf`;
        link.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      },
      error: (e) => this.err.set(e.error?.error || 'Could not download receipt')
    });
  }

  badgeFor(status: string | undefined): string {
    return status === 'PAID' ? 'badge-success'
         : status === 'PENDING' ? 'badge-warning'
         : status === 'REFUNDED' ? 'badge-info'
         : 'badge-danger';
  }
}
