import { TestBed } from '@angular/core/testing';
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { AuthService } from './auth.service';
import { environment } from '../../../environments/environment';
import { User, AuthResponse } from '../models';

describe('AuthService', () => {
  let service: AuthService;
  let http: HttpTestingController;
  const api = `${environment.apiUrl}/auth`;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      providers: [AuthService]
    });
    service = TestBed.inject(AuthService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should start unauthenticated when localStorage is empty', () => {
    expect(service.isAuthenticated()).toBeFalse();
    expect(service.currentUser()).toBeNull();
  });

  it('register() should POST user payload to /auth/register', () => {
    const user: User = {
      fullName: 'Test User', email: 't@x.com', passwordHash: 'pass', role: 'DRIVER'
    };
    service.register(user).subscribe();

    const req = http.expectOne(`${api}/register`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(user);
    req.flush({ ...user, userId: 1 });
  });

  it('login() should store token and update signals', () => {
    const tokenResp: AuthResponse = { token: 'eyJhbGc...', type: 'Bearer' };
    const userResp: User = {
      userId: 1, fullName: 'Rahul', email: 'rahul@x.com', role: 'DRIVER'
    };

    service.login('rahul@x.com', 'pass').subscribe();

    const loginReq = http.expectOne(`${api}/login`);
    expect(loginReq.request.method).toBe('POST');
    loginReq.flush(tokenResp);

    const userReq = http.expectOne(`${api}/user/email/rahul@x.com`);
    userReq.flush(userResp);

    expect(service.token()).toBe('eyJhbGc...');
    expect(service.currentUser()?.fullName).toBe('Rahul');
    expect(service.isAuthenticated()).toBeTrue();
    expect(localStorage.getItem('parkease_token')).toBe('eyJhbGc...');
  });

  it('logout() should clear token, user, and localStorage', () => {
    localStorage.setItem('parkease_token', 'x');
    localStorage.setItem('parkease_user', JSON.stringify({ userId: 1 }));
    service = TestBed.inject(AuthService);
    service.token.set('x');
    service.currentUser.set({ userId: 1, fullName: 'x', email: 'x', role: 'DRIVER' });

    service.logout();

    expect(service.token()).toBeNull();
    expect(service.currentUser()).toBeNull();
    expect(localStorage.getItem('parkease_token')).toBeNull();
    expect(service.isAuthenticated()).toBeFalse();
  });

  it('role() should reflect the current user role', () => {
    service.currentUser.set({ userId: 1, fullName: 'A', email: 'a', role: 'ADMIN' });
    expect(service.role()).toBe('ADMIN');
  });
});
