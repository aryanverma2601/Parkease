import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Vehicle } from '../models';

@Injectable({ providedIn: 'root' })
export class VehicleService {
  private readonly api = `${environment.apiUrl}/vehicles`;
  constructor(private http: HttpClient) {}

  register(v: Vehicle): Observable<Vehicle> { return this.http.post<Vehicle>(this.api, v); }
  getByOwner(id: number): Observable<Vehicle[]> { return this.http.get<Vehicle[]>(`${this.api}/owner/${id}`); }
  getById(id: number): Observable<Vehicle> { return this.http.get<Vehicle>(`${this.api}/${id}`); }
  getAll(): Observable<Vehicle[]> { return this.http.get<Vehicle[]>(this.api); }
  update(id: number, v: Partial<Vehicle>): Observable<Vehicle> { return this.http.put<Vehicle>(`${this.api}/${id}`, v); }
  delete(id: number) { return this.http.delete(`${this.api}/${id}`); }
}
