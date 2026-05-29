import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

@Injectable({ providedIn: 'root' })
export class AnalyticsService {
  private readonly api = `${environment.apiUrl}/analytics`;
  constructor(private http: HttpClient) {}

  occupancyRate(lotId: number): Observable<{occupancyRate:number}> {
    return this.http.get<{occupancyRate:number}>(`${this.api}/lot/${lotId}/occupancy-rate`);
  }
  byHour(lotId: number): Observable<Record<number, number>> {
    return this.http.get<Record<number, number>>(`${this.api}/lot/${lotId}/by-hour`);
  }
  peakHours(lotId: number): Observable<number[]> {
    return this.http.get<number[]>(`${this.api}/lot/${lotId}/peak-hours`);
  }
  spotTypes(lotId: number): Observable<Record<string, number>> {
    return this.http.get<Record<string, number>>(`${this.api}/lot/${lotId}/spot-types`);
  }
  dailyReport(lotId: number): Observable<any> {
    return this.http.get(`${this.api}/lot/${lotId}/daily-report`);
  }
  platformSummary(): Observable<any> {
    return this.http.get(`${this.api}/platform-summary`);
  }
}
