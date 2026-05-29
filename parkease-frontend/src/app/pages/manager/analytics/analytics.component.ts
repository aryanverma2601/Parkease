import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { NavbarComponent } from '../../../shared/components/navbar.component';
import { LotService } from '../../../core/services/lot.service';
import { AnalyticsService } from '../../../core/services/analytics.service';
import { PaymentService } from '../../../core/services/payment.service';
import { AuthService } from '../../../core/services/auth.service';
import { ParkingLot } from '../../../core/models';

@Component({
  selector: 'app-manager-analytics',
  standalone: true,
  imports: [CommonModule, FormsModule, NavbarComponent],
  template: `
    <app-navbar></app-navbar>
    <div class="container" style="padding: 48px 24px;">
      <span class="eyebrow">MANAGER · ANALYTICS</span>
      <h1 class="display-2 mt-2">Performance Insights</h1>

      @if (lots().length > 0) {
        <div class="lot-selector mt-6">
          <label class="mono small muted">SELECT LOT</label>
          <select [(ngModel)]="selectedLotId" (change)="loadAnalytics()">
            @for (lot of lots(); track lot.lotId) {
              <option [value]="lot.lotId">{{ lot.name }} · {{ lot.city }}</option>
            }
          </select>
        </div>

        <div class="metrics-grid mt-8">
          <div class="metric-card">
            <span class="eyebrow">OCCUPANCY</span>
            <div class="metric-num">{{ occupancyRate().toFixed(1) }}%</div>
            <div class="bar">
              <div class="bar-fill" [style.width.%]="occupancyRate()"></div>
            </div>
          </div>

          <div class="metric-card accent">
            <span class="eyebrow">TOTAL REVENUE</span>
            <div class="metric-num">₹{{ revenue().toFixed(0) }}</div>
            <span class="small">All-time, this lot</span>
          </div>

          <div class="metric-card">
            <span class="eyebrow">AVG DURATION</span>
            <div class="metric-num">{{ avgDuration().toFixed(1) }}<span class="unit">hrs</span></div>
            <span class="muted small">Per booking</span>
          </div>
        </div>

        <div class="grid-2 mt-8">
          <div class="card">
            <h2 class="heading-md mb-4">Peak Hours</h2>
            @if (peakHours().length === 0) {
              <p class="muted">Not enough data yet.</p>
            } @else {
              <div class="peak-hours">
                @for (hr of peakHours(); track hr; let i = $index) {
                  <div class="peak-row">
                    <span class="rank mono">#{{ i + 1 }}</span>
                    <span class="hour">{{ hr }}:00 – {{ hr + 1 }}:00</span>
                    <span class="badge badge-success">PEAK</span>
                  </div>
                }
              </div>
            }
          </div>

          <div class="card">
            <h2 class="heading-md mb-4">Hourly Occupancy</h2>
            @if (hourlyData().length === 0) {
              <p class="muted">No occupancy logs yet.</p>
            } @else {
              <div class="hour-chart">
                @for (item of hourlyData(); track item.hour) {
                  <div class="hour-bar">
                    <div class="hr-fill" [style.height.%]="item.rate"></div>
                    <span class="mono small">{{ item.hour }}</span>
                  </div>
                }
              </div>
            }
          </div>
        </div>

        <div class="card mt-6">
          <h2 class="heading-md mb-4">Spot Type Usage</h2>
          @if (spotTypesArr().length === 0) {
            <p class="muted">No data yet.</p>
          } @else {
            @for (entry of spotTypesArr(); track entry.type) {
              <div class="type-row">
                <span class="type-label">{{ entry.type }}</span>
                <div class="type-bar">
                  <div class="type-fill" [style.width.%]="(entry.count / maxTypeCount()) * 100"></div>
                </div>
                <span class="mono small">{{ entry.count }}</span>
              </div>
            }
          }
        </div>

        <button class="btn btn-primary mt-6" (click)="generateDailyReport()">Generate Daily Report</button>

        @if (dailyReport()) {
          <div class="card mt-4 fade-up">
            <h2 class="heading-md mb-4">Daily Report — {{ dailyReport().date }}</h2>
            <pre class="report mono small">{{ dailyReport() | json }}</pre>
          </div>
        }
      } @else {
        <div class="card mt-6"><strong>You don't have any lots yet.</strong></div>
      }
    </div>
  `,
  styles: [`
    :host { display: block; background: #fafafa; min-height: 100vh; }
    .lot-selector { display: flex; flex-direction: column; gap: 6px; max-width: 400px; }
    .lot-selector select { padding: 12px 14px; border: 1px solid var(--border); border-radius: var(--r-sm); font-size: 0.95rem; }
    .metrics-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; }
    .metric-card { background: var(--surface); padding: 28px; border: 1px solid var(--border); border-radius: var(--r-lg); }
    .metric-card.accent { background: var(--ink); color: var(--surface); border-color: var(--ink); }
    .metric-card.accent .small { color: var(--accent); }
    .metric-card .eyebrow { display: block; margin-bottom: 16px; }
    .metric-num { font-family: var(--font-display); font-size: 3rem; font-weight: 700; line-height: 1; letter-spacing: -0.03em; margin-bottom: 8px; }
    .unit { font-size: 1.4rem; margin-left: 6px; color: var(--ink-muted); }
    .bar { height: 6px; background: rgba(0,0,0,0.08); border-radius: 3px; overflow: hidden; margin-top: 12px; }
    .bar-fill { height: 100%; background: var(--accent); border-radius: 3px; transition: width 0.6s; }
    .grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 24px; }
    .peak-row { display: flex; align-items: center; gap: 16px; padding: 14px 0; border-bottom: 1px solid var(--border); }
    .peak-row:last-child { border-bottom: none; }
    .rank { font-size: 0.85rem; color: var(--ink-muted); width: 30px; }
    .hour { flex: 1; font-weight: 500; }
    .hour-chart { display: flex; gap: 4px; align-items: flex-end; height: 200px; padding: 16px 0; }
    .hour-bar { flex: 1; display: flex; flex-direction: column; align-items: center; gap: 4px; height: 100%; }
    .hr-fill { width: 100%; background: var(--ink); border-radius: 4px 4px 0 0; min-height: 4px; transition: height 0.4s; }
    .small { font-size: 0.78rem; }
    .muted { color: var(--ink-muted); }
    .type-row { display: grid; grid-template-columns: 120px 1fr 60px; gap: 12px; align-items: center; padding: 10px 0; }
    .type-label { font-weight: 500; font-size: 0.92rem; }
    .type-bar { height: 8px; background: rgba(0,0,0,0.06); border-radius: 4px; overflow: hidden; }
    .type-fill { height: 100%; background: var(--accent-cool); border-radius: 4px; }
    .report { background: rgba(0,0,0,0.04); padding: 16px; border-radius: 8px; max-height: 300px; overflow-y: auto; }
    @media (max-width: 900px) {
      .metrics-grid { grid-template-columns: 1fr; }
      .grid-2 { grid-template-columns: 1fr; }
    }
  `]
})
export class ManagerAnalyticsComponent implements OnInit {
  private lotSvc = inject(LotService);
  private analyticsSvc = inject(AnalyticsService);
  private paySvc = inject(PaymentService);
  private auth = inject(AuthService);

  lots = signal<ParkingLot[]>([]);
  selectedLotId: number | null = null;

  occupancyRate = signal(0);
  revenue = signal(0);
  avgDuration = signal(0);
  peakHours = signal<number[]>([]);
  hourlyData = signal<{hour:number, rate:number}[]>([]);
  spotTypesArr = signal<{type:string, count:number}[]>([]);
  maxTypeCount = signal(1);
  dailyReport = signal<any>(null);

  ngOnInit() {
    const id = this.auth.currentUser()?.userId;
    if (!id) return;
    this.lotSvc.getByManager(id).subscribe(lots => {
      this.lots.set(lots);
      if (lots.length > 0) {
        this.selectedLotId = lots[0].lotId!;
        this.loadAnalytics();
      }
    });
  }

  loadAnalytics() {
    if (!this.selectedLotId) return;
    const id = this.selectedLotId;

    this.analyticsSvc.occupancyRate(id).subscribe(r => this.occupancyRate.set(r.occupancyRate));
    this.paySvc.revenue(id).subscribe(r => this.revenue.set(r.totalRevenue));
    this.analyticsSvc.peakHours(id).subscribe(p => this.peakHours.set(p));

    this.analyticsSvc.byHour(id).subscribe(hourly => {
      const arr: {hour:number, rate:number}[] = [];
      for (let h = 0; h < 24; h++) {
        arr.push({ hour: h, rate: hourly[h] || 0 });
      }
      this.hourlyData.set(arr);
    });

    this.analyticsSvc.spotTypes(id).subscribe(types => {
      const arr = Object.entries(types).map(([type, count]) => ({ type, count: Number(count) }));
      this.spotTypesArr.set(arr);
      this.maxTypeCount.set(Math.max(1, ...arr.map(a => a.count)));
    });

    // Approx avg duration from daily report
    this.analyticsSvc.dailyReport(id).subscribe(r => {
      if (r?.avgDuration !== undefined) this.avgDuration.set(r.avgDuration);
    });
  }

  generateDailyReport() {
    if (!this.selectedLotId) return;
    this.analyticsSvc.dailyReport(this.selectedLotId).subscribe(r => this.dailyReport.set(r));
  }
}
