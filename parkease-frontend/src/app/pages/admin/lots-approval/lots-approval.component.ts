import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { NavbarComponent } from '../../../shared/components/navbar.component';
import { LotService } from '../../../core/services/lot.service';
import { ParkingLot } from '../../../core/models';

@Component({
  selector: 'app-lots-approval',
  standalone: true,
  imports: [CommonModule, NavbarComponent],
  template: `
    <app-navbar></app-navbar>
    <div class="container" style="padding: 48px 24px;">
      <span class="eyebrow">ADMIN · APPROVALS</span>
      <h1 class="display-2 mt-2">Lot Approvals</h1>
      <p class="muted">Review and approve new parking lots before they go live.</p>

      @if (msg()) { <div class="alert alert-success mt-4">{{ msg() }}</div> }
      @if (err()) { <div class="alert alert-error mt-4">{{ err() }}</div> }

      @if (pending().length === 0) {
        <div class="card mt-6 success-card">
          <strong>🎉 All caught up.</strong>
          <p class="muted small mt-2">No pending lot applications. Check back later.</p>
        </div>
      }

      <div class="lots-grid mt-6">
        @for (lot of pending(); track lot.lotId) {
          <div class="lot-card">
            <span class="badge badge-warning">PENDING APPROVAL</span>
            <h2 class="heading-md mt-4">{{ lot.name }}</h2>
            <p class="muted small">{{ lot.address }}, {{ lot.city }}</p>

            <div class="lot-detail mt-4">
              <div class="kv"><span>Manager ID</span><strong>#{{ lot.managerId }}</strong></div>
              <div class="kv"><span>Total Spots</span><strong>{{ lot.totalSpots }}</strong></div>
              <div class="kv"><span>Hours</span><strong>{{ lot.openTime || '–' }} – {{ lot.closeTime || '–' }}</strong></div>
              @if (lot.latitude && lot.longitude) {
                <div class="kv"><span>Location</span><strong class="mono small">{{ lot.latitude.toFixed(4) }}, {{ lot.longitude.toFixed(4) }}</strong></div>
              }
            </div>

            <div class="actions mt-4">
              <button class="btn btn-accent" (click)="approve(lot)">✓ Approve</button>
              <button class="btn btn-ghost" (click)="reject(lot)">✗ Reject</button>
            </div>
          </div>
        }
      </div>

      <h2 class="heading-md mt-8 mb-4">Already Approved ({{ approved().length }})</h2>
      <div class="approved-grid">
        @for (lot of approved(); track lot.lotId) {
          <div class="approved-card">
            <strong>{{ lot.name }}</strong>
            <div class="muted small">{{ lot.city }} · {{ lot.totalSpots }} spots</div>
            @if (lot.isOpen) { <span class="badge badge-success">OPEN</span> }
            @else { <span class="badge badge-danger">CLOSED</span> }
          </div>
        }
      </div>
    </div>
  `,
  styles: [`
    :host { display: block; background: #fafafa; min-height: 100vh; }
    .success-card { background: rgba(0, 217, 126, 0.05); border-color: rgba(0, 217, 126, 0.2); }
    .muted { color: var(--ink-muted); }
    .small { font-size: 0.85rem; }
    .lots-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(380px, 1fr)); gap: 16px; }
    .lot-card { background: var(--surface); padding: 28px; border: 1px solid var(--border); border-radius: var(--r-lg); }
    .lot-detail { display: flex; flex-direction: column; gap: 8px; padding: 16px 0; border-top: 1px solid var(--border); border-bottom: 1px solid var(--border); }
    .kv { display: flex; justify-content: space-between; align-items: center; font-size: 0.92rem; }
    .kv span { color: var(--ink-muted); }
    .actions { display: flex; gap: 8px; }
    .approved-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(240px, 1fr)); gap: 12px; }
    .approved-card { background: var(--surface); padding: 16px; border: 1px solid var(--border); border-radius: var(--r-md); display: flex; flex-direction: column; gap: 6px; }
    .approved-card .badge { align-self: flex-start; }
  `]
})
export class LotsApprovalComponent implements OnInit {
  private lotSvc = inject(LotService);

  allLots = signal<ParkingLot[]>([]);
  msg = signal<string | null>(null);
  err = signal<string | null>(null);

  pending = () => this.allLots().filter(l => !l.isApproved);
  approved = () => this.allLots().filter(l => l.isApproved);

  ngOnInit() { this.refresh(); }

  refresh() {
    this.lotSvc.getAll().subscribe(l => this.allLots.set(l));
  }

  approve(lot: ParkingLot) {
    this.lotSvc.approve(lot.lotId!).subscribe({
      next: () => { this.msg.set(`${lot.name} approved & live.`); this.refresh(); },
      error: (e) => this.err.set(e.error?.error || 'Approval failed')
    });
  }

  reject(lot: ParkingLot) {
    if (!confirm(`Reject and delete "${lot.name}"? This cannot be undone.`)) return;
    this.lotSvc.delete(lot.lotId!).subscribe({
      next: () => { this.msg.set('Lot rejected.'); this.refresh(); },
      error: (e) => this.err.set(e.error?.error || 'Reject failed')
    });
  }
}
