import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Payment } from '../models';

export interface GatewayOrderResponse {
  keyId: string;
  localPaymentId: number;
  orderId: string;
  amount: number;
  currency: string;
  name: string;
  description?: string;
}

export interface GatewayVerifyRequest {
  localPaymentId: string;
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}

@Injectable({ providedIn: 'root' })
export class PaymentService {
  private readonly api = `${environment.apiUrl}/payments`;
  constructor(private http: HttpClient) {}

  process(p: Payment): Observable<Payment> { return this.http.post<Payment>(this.api, p); }
  createGatewayOrder(p: Payment): Observable<GatewayOrderResponse> {
    return this.http.post<GatewayOrderResponse>(`${this.api}/gateway/order`, p);
  }
  verifyGatewayPayment(payload: GatewayVerifyRequest): Observable<Payment> {
    return this.http.post<Payment>(`${this.api}/gateway/verify`, payload);
  }
  getByBooking(id: number): Observable<Payment> { return this.http.get<Payment>(`${this.api}/booking/${id}`); }
  getByUser(id: number): Observable<Payment[]> { return this.http.get<Payment[]>(`${this.api}/user/${id}`); }
  getHistory(id: number): Observable<Payment[]> { return this.http.get<Payment[]>(`${this.api}/history/${id}`); }
  getAll(): Observable<Payment[]> { return this.http.get<Payment[]>(this.api); }
  refund(id: number): Observable<Payment> { return this.http.post<Payment>(`${this.api}/${id}/refund`, {}); }
  receipt(id: number): Observable<{receipt:string}> { return this.http.get<{receipt:string}>(`${this.api}/${id}/receipt`); }
  receiptPdf(id: number): Observable<Blob> {
    return this.http.get(`${this.api}/${id}/receipt.pdf`, { responseType: 'blob' });
  }
  revenue(lotId: number): Observable<{totalRevenue:number}> { return this.http.get<{totalRevenue:number}>(`${this.api}/revenue/${lotId}`); }
}
