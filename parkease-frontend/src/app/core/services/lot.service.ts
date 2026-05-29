import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ParkingLot } from '../models';

@Injectable({ providedIn: 'root' })
export class LotService {
  private readonly api = `${environment.apiUrl}/lots`;
  constructor(private http: HttpClient) {}

  getAll(): Observable<ParkingLot[]> { return this.http.get<ParkingLot[]>(this.api); }
  getById(id: number): Observable<ParkingLot> { return this.http.get<ParkingLot>(`${this.api}/${id}`); }
  getByCity(city: string): Observable<ParkingLot[]> { return this.http.get<ParkingLot[]>(`${this.api}/city/${city}`); }
  getByManager(id: number): Observable<ParkingLot[]> { return this.http.get<ParkingLot[]>(`${this.api}/manager/${id}`); }
  getNearby(lat: number, lng: number, radius = 5): Observable<ParkingLot[]> {
    return this.http.get<ParkingLot[]>(`${this.api}/nearby?lat=${lat}&lng=${lng}&radius=${radius}`);
  }
  search(q: string): Observable<ParkingLot[]> { return this.http.get<ParkingLot[]>(`${this.api}/search?q=${q}`); }
  getPending(): Observable<ParkingLot[]> { return this.http.get<ParkingLot[]>(`${this.api}/pending`); }
  create(lot: ParkingLot): Observable<ParkingLot> { return this.http.post<ParkingLot>(this.api, lot); }
  update(id: number, lot: Partial<ParkingLot>): Observable<ParkingLot> { return this.http.put<ParkingLot>(`${this.api}/${id}`, lot); }
  toggleOpen(id: number) { return this.http.put(`${this.api}/${id}/toggle`, {}); }
  approve(id: number): Observable<ParkingLot> { return this.http.put<ParkingLot>(`${this.api}/${id}/approve`, {}); }
  delete(id: number) { return this.http.delete(`${this.api}/${id}`); }
}
