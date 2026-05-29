import { Injectable, signal, computed } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { User, AuthResponse } from '../models';

type OAuthProvider = 'google' | 'github';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly api = `${environment.apiUrl}/auth`;
  private readonly oauthBaseUrl = `${environment.authServiceUrl}/oauth2/authorization`;

  // Signals for reactivity
  currentUser = signal<User | null>(this.loadUser());
  token = signal<string | null>(localStorage.getItem('parkease_token'));
  isAuthenticated = computed(() => !!this.token());
  role = computed(() => this.currentUser()?.role ?? null);

  constructor(private http: HttpClient) {}

  register(user: User): Observable<User> {
    return this.http.post<User>(`${this.api}/register`, user);
  }

  verifyEmailOtp(email: string, otp: string): Observable<{ message: string }> {
    return this.http.post<{ message: string }>(`${this.api}/verify-email-otp`, { email, otp });
  }

  resendVerification(email: string): Observable<{ message: string }> {
    return this.http.post<{ message: string }>(`${this.api}/resend-verification`, { email });
  }

  oauthLoginUrl(provider: OAuthProvider): string {
    return `${this.oauthBaseUrl}/${provider}`;
  }

  login(email: string, password: string): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.api}/login`, { email, password }).pipe(
      tap((res) => {
        localStorage.setItem('parkease_token', res.token);
        this.token.set(res.token);
        this.fetchUserByEmail(email).subscribe();
      })
    );
  }

  completeOAuthLogin(token: string): Observable<User> {
    localStorage.setItem('parkease_token', token);
    this.token.set(token);

    const claims = this.decodeJwtPayload(token);
    const email = claims?.sub;

    if (!email) {
      return throwError(() => new Error('OAuth token did not include an email address.'));
    }

    return this.fetchUserByEmail(email);
  }

  fetchUserByEmail(email: string): Observable<User> {
    return this.http.get<User>(`${this.api}/user/email/${email}`).pipe(
      tap((user) => {
        localStorage.setItem('parkease_user', JSON.stringify(user));
        this.currentUser.set(user);
      })
    );
  }

  getProfile(id: number): Observable<User> {
    return this.http.get<User>(`${this.api}/profile/${id}`);
  }

  updateProfile(id: number, user: Partial<User>): Observable<User> {
    return this.http.put<User>(`${this.api}/profile/${id}`, user).pipe(
      tap((updated) => {
        localStorage.setItem('parkease_user', JSON.stringify(updated));
        this.currentUser.set(updated);
      })
    );
  }

  changePassword(id: number, oldPassword: string, newPassword: string) {
    return this.http.put(`${this.api}/password/${id}`, { oldPassword, newPassword });
  }

  logout() {
    localStorage.removeItem('parkease_token');
    localStorage.removeItem('parkease_user');
    this.token.set(null);
    this.currentUser.set(null);
  }

  private loadUser(): User | null {
    const raw = localStorage.getItem('parkease_user');
    return raw ? JSON.parse(raw) : null;
  }

  private decodeJwtPayload(token: string): { sub?: string; role?: User['role']; userId?: number } | null {
    try {
      const payload = token.split('.')[1];
      const normalized = payload.replace(/-/g, '+').replace(/_/g, '/');
      const padded = normalized.padEnd(normalized.length + (4 - normalized.length % 4) % 4, '=');
      return JSON.parse(atob(padded));
    } catch {
      return null;
    }
  }
}
