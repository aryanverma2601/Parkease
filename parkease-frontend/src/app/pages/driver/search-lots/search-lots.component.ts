import { Component, OnInit, AfterViewInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import * as L from 'leaflet';
import { NavbarComponent } from '../../../shared/components/navbar.component';
import { LotService } from '../../../core/services/lot.service';
import { ParkingLot } from '../../../core/models';
import { environment } from '../../../../environments/environment';

@Component({
  selector: 'app-search-lots',
  standalone: true,
  imports: [CommonModule, FormsModule, NavbarComponent],
  template: `
    <app-navbar></app-navbar>
    <div class="container" style="padding: 32px 24px;">
      <div class="search-head">
        <div>
          <span class="eyebrow">FIND PARKING</span>
          <h1 class="display-2 mt-2">Where to today?</h1>
        </div>
      </div>

      <div class="search-bar mt-6">
        <input [(ngModel)]="query" placeholder="Search by city, address, or landmark..." (keyup.enter)="search()">
        <button class="btn btn-primary" (click)="search()">Search</button>
        <button class="btn btn-ghost" (click)="locate()">📍 Use my location</button>
      </div>

      <div class="results-grid mt-6">
        <div class="lots-list">
          @if (loading()) {
            <div class="card flex items-center gap-3"><div class="spinner"></div> Loading lots...</div>
          }
          @if (!loading() && lots().length === 0) {
            <div class="card">
              <strong>No lots found.</strong>
              <p class="muted small mt-2">Try a different search or use your location.</p>
            </div>
          }
          @for (lot of lots(); track lot.lotId) {
            <div class="lot-card" (click)="openLot(lot)">
              <div class="flex justify-between items-center">
                <div>
                  <strong class="lot-name">{{ lot.name }}</strong>
                  <div class="muted small">{{ lot.address }}, {{ lot.city }}</div>
                </div>
                <div class="lot-availability">
                  <div class="avail-num">{{ lot.availableSpots ?? 0 }}</div>
                  <div class="mono small">/ {{ lot.totalSpots }}</div>
                </div>
              </div>
              <div class="lot-meta mt-4">
                <span class="badge" [class]="lot.isOpen ? 'badge-success' : 'badge-danger'">
                  {{ lot.isOpen ? 'OPEN' : 'CLOSED' }}
                </span>
                @if (lot.openTime) {
                  <span class="mono small muted">{{ lot.openTime }} – {{ lot.closeTime }}</span>
                }
              </div>
            </div>
          }
        </div>

        <div class="map-wrap">
          <div id="map" class="map"></div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    :host { display: block; background: #fafafa; min-height: 100vh; }
    .search-head .eyebrow { display: block; }
    .search-bar {
      display: flex; gap: 8px;
      background: var(--surface);
      padding: 8px;
      border-radius: 999px;
      border: 1px solid var(--border);
      box-shadow: 0 8px 24px rgba(0,0,0,0.04);
    }
    .search-bar input {
      flex: 1; padding: 12px 18px; border: none; outline: none;
      background: transparent; font-size: 1rem;
    }
    .results-grid { display: grid; grid-template-columns: 1fr 1.2fr; gap: 24px; }
    .lots-list { display: flex; flex-direction: column; gap: 12px; max-height: 70vh; overflow-y: auto; padding-right: 8px; }
    .lot-card {
      background: var(--surface);
      padding: 20px;
      border-radius: var(--r-lg);
      border: 1px solid var(--border);
      cursor: pointer;
      transition: all 0.18s;
    }
    .lot-card:hover { transform: translateX(4px); border-color: var(--ink); }
    .lot-name { font-size: 1.1rem; }
    .muted { color: var(--ink-muted); }
    .small { font-size: 0.85rem; }
    .lot-availability { text-align: right; }
    .avail-num { font-family: var(--font-display); font-size: 2rem; font-weight: 700; line-height: 1; }
    .lot-meta { display: flex; align-items: center; gap: 12px; }
    .map-wrap { position: sticky; top: 100px; }
    .map { height: 70vh; border-radius: var(--r-lg); border: 1px solid var(--border); }
    @media (max-width: 900px) {
      .results-grid { grid-template-columns: 1fr; }
      .map-wrap { position: static; }
      .map { height: 50vh; }
    }
  `]
})
export class SearchLotsComponent implements OnInit, AfterViewInit {
  private lotService = inject(LotService);
  private router = inject(Router);

  lots = signal<ParkingLot[]>([]);
  loading = signal(false);
  query = '';

  private map?: L.Map;
  private markers: L.Marker[] = [];

  ngOnInit() { this.locate(); }

  ngAfterViewInit() {
    setTimeout(() => this.initMap(), 50);
  }

  private initMap() {
    const lat = environment.defaultLat;
    const lng = environment.defaultLng;
    this.map = L.map('map').setView([lat, lng], 13);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© OpenStreetMap',
      maxZoom: 19
    }).addTo(this.map);
    this.refreshMarkers();
  }

  private refreshMarkers() {
    if (!this.map) return;
    this.markers.forEach(m => m.remove());
    this.markers = [];
    const customIcon = L.divIcon({
      className: 'parkease-marker',
      html: `<div style="width:36px;height:36px;background:#0a0a0a;color:#e8ff4a;
        border-radius:50% 50% 50% 0;transform:rotate(-45deg);display:grid;place-items:center;
        box-shadow:0 4px 12px rgba(0,0,0,0.3);"><span style="transform:rotate(45deg);font-weight:700;font-size:14px;">P</span></div>`,
      iconSize: [36, 36],
      iconAnchor: [18, 36]
    });
    for (const lot of this.lots()) {
      if (lot.latitude && lot.longitude) {
        const m = L.marker([lot.latitude, lot.longitude], { icon: customIcon })
          .addTo(this.map)
          .bindPopup(`
            <div style="font-family:Inter,sans-serif">
              <strong>${lot.name}</strong><br>
              <span style="color:#888;font-size:0.85rem">${lot.address}</span><br>
              <strong style="color:#0a0a0a">${lot.availableSpots ?? 0} / ${lot.totalSpots}</strong> spots free
            </div>
          `);
        m.on('click', () => this.openLot(lot));
        this.markers.push(m);
      }
    }
    if (this.markers.length > 0) {
      const group = L.featureGroup(this.markers);
      this.map.fitBounds(group.getBounds().pad(0.2));
    }
  }

  locate() {
    this.loading.set(true);
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          this.fetchNearby(pos.coords.latitude, pos.coords.longitude);
          if (this.map) this.map.setView([pos.coords.latitude, pos.coords.longitude], 14);
        },
        () => this.fetchNearby(environment.defaultLat, environment.defaultLng)
      );
    } else {
      this.fetchNearby(environment.defaultLat, environment.defaultLng);
    }
  }

  private fetchNearby(lat: number, lng: number) {
    this.lotService.getNearby(lat, lng, environment.searchRadiusKm).subscribe({
      next: (lots) => {
        if (lots.length > 0) {
          this.showLots(lots);
          return;
        }
        this.fetchWiderNearby(lat, lng);
      },
      error: () => {
        this.fetchApprovedLots();
      }
    });
  }

  private fetchWiderNearby(lat: number, lng: number) {
    this.lotService.getNearby(lat, lng, 25).subscribe({
      next: (lots) => {
        if (lots.length > 0) {
          this.showLots(lots);
          return;
        }
        this.fetchApprovedLots();
      },
      error: () => this.fetchApprovedLots()
    });
  }

  private fetchApprovedLots() {
    this.lotService.getAll().subscribe({
      next: (all) => this.showLots(all.filter(l => l.isApproved)),
      error: () => {
        this.loading.set(false);
        this.refreshMarkers();
      }
    });
  }

  private showLots(lots: ParkingLot[]) {
    this.lots.set(lots);
    this.loading.set(false);
    this.refreshMarkers();
  }

  search() {
    if (!this.query.trim()) return this.locate();
    this.loading.set(true);
    this.lotService.search(this.query).subscribe({
      next: (lots) => {
        this.showLots(lots);
      },
      error: () => this.loading.set(false)
    });
  }

  openLot(lot: ParkingLot) {
    this.router.navigate(['/driver/lots', lot.lotId]);
  }
}
