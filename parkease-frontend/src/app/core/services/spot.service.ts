import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ParkingSpot } from '../models';

@Injectable({ providedIn: 'root' })
export class SpotService {
  private readonly api = `${environment.apiUrl}/spots`;
  constructor(private http: HttpClient) {}

  add(spot: ParkingSpot): Observable<ParkingSpot> { return this.http.post<ParkingSpot>(this.api, spot); }
  addBulk(spots: ParkingSpot[]): Observable<ParkingSpot[]> { return this.http.post<ParkingSpot[]>(`${this.api}/bulk`, spots); }
  getById(id: number): Observable<ParkingSpot> { return this.http.get<ParkingSpot>(`${this.api}/${id}`); }
  getByLot(lotId: number): Observable<ParkingSpot[]> { return this.http.get<ParkingSpot[]>(`${this.api}/lot/${lotId}`); }
  getAvailable(lotId: number): Observable<ParkingSpot[]> { return this.http.get<ParkingSpot[]>(`${this.api}/lot/${lotId}/available`); }
  countAvailable(lotId: number): Observable<{availableCount:number}> { return this.http.get<{availableCount:number}>(`${this.api}/lot/${lotId}/count`); }
  reserve(id: number) { return this.http.put(`${this.api}/${id}/reserve`, {}); }
  occupy(id: number) { return this.http.put(`${this.api}/${id}/occupy`, {}); }
  release(id: number) { return this.http.put(`${this.api}/${id}/release`, {}); }
  update(id: number, spot: Partial<ParkingSpot>) { return this.http.put<ParkingSpot>(`${this.api}/${id}`, spot); }
  delete(id: number) { return this.http.delete(`${this.api}/${id}`); }
}
