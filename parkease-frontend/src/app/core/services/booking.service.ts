import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Booking } from '../models';

@Injectable({ providedIn: 'root' })
export class BookingService {
  private readonly api = `${environment.apiUrl}/bookings`;
  constructor(private http: HttpClient) {}

  create(booking: Booking): Observable<Booking> { return this.http.post<Booking>(this.api, booking); }
  getById(id: number): Observable<Booking> { return this.http.get<Booking>(`${this.api}/${id}`); }
  getByUser(id: number): Observable<Booking[]> { return this.http.get<Booking[]>(`${this.api}/user/${id}`); }
  getByLot(id: number): Observable<Booking[]> { return this.http.get<Booking[]>(`${this.api}/lot/${id}`); }
  getActive(lotId: number): Observable<Booking[]> { return this.http.get<Booking[]>(`${this.api}/lot/${lotId}/active`); }
  getHistory(userId: number): Observable<Booking[]> { return this.http.get<Booking[]>(`${this.api}/history/${userId}`); }
  getAll(): Observable<Booking[]> { return this.http.get<Booking[]>(this.api); }
  cancel(id: number) { return this.http.put(`${this.api}/${id}/cancel`, {}); }
  checkIn(id: number): Observable<Booking> { return this.http.put<Booking>(`${this.api}/${id}/checkin`, {}); }
  checkOut(id: number): Observable<Booking> { return this.http.put<Booking>(`${this.api}/${id}/checkout`, {}); }
  extend(id: number, newEndTime: string): Observable<Booking> {
    return this.http.put<Booking>(`${this.api}/${id}/extend`, { newEndTime });
  }
  amount(id: number): Observable<{amount:number}> { return this.http.get<{amount:number}>(`${this.api}/${id}/amount`); }
}
