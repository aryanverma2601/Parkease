import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Notification } from '../models';

@Injectable({ providedIn: 'root' })
export class NotificationService {
  private readonly api = `${environment.apiUrl}/notifications`;
  constructor(private http: HttpClient) {}

  getByRecipient(id: number): Observable<Notification[]> { return this.http.get<Notification[]>(`${this.api}/recipient/${id}`); }
  unreadCount(id: number): Observable<{unread:number}> { return this.http.get<{unread:number}>(`${this.api}/recipient/${id}/unread-count`); }
  markRead(id: number) { return this.http.put(`${this.api}/${id}/read`, {}); }
  markAllRead(recipientId: number) { return this.http.put(`${this.api}/recipient/${recipientId}/read-all`, {}); }
  delete(id: number) { return this.http.delete(`${this.api}/${id}`); }
  send(n: Notification): Observable<Notification> { return this.http.post<Notification>(this.api, n); }
  sendBulk(payload: { recipients: number[], title: string, message: string }) { return this.http.post(`${this.api}/bulk`, payload); }
  getAll(): Observable<Notification[]> { return this.http.get<Notification[]>(this.api); }
}
