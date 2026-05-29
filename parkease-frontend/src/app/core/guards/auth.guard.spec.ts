/// <reference types="jasmine" />
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { authGuard, roleGuard } from './auth.guard';
import { AuthService } from '../services/auth.service';

describe('authGuard / roleGuard', () => {
  let routerSpy: jasmine.SpyObj<Router>;
  let mockAuth: any;

  beforeEach(() => {
    routerSpy = jasmine.createSpyObj('Router', ['navigate']);
    mockAuth = {
      isAuthenticated: () => false,
      role: () => null
    };

    TestBed.configureTestingModule({
      providers: [
        { provide: Router, useValue: routerSpy },
        { provide: AuthService, useValue: mockAuth }
      ]
    });
  });

  it('authGuard should redirect to /login when not authenticated', () => {
    const result = TestBed.runInInjectionContext(() => authGuard({} as any, {} as any));
    expect(result).toBeFalse();
    expect(routerSpy.navigate).toHaveBeenCalledWith(['/login']);
  });

  it('authGuard should allow when authenticated', () => {
    mockAuth.isAuthenticated = () => true;
    const result = TestBed.runInInjectionContext(() => authGuard({} as any, {} as any));
    expect(result).toBeTrue();
  });

  it('roleGuard should reject when role is not allowed', () => {
    mockAuth.isAuthenticated = () => true;
    mockAuth.role = () => 'DRIVER';
    const guard = roleGuard(['ADMIN']);
    const result = TestBed.runInInjectionContext(() => guard({} as any, {} as any));
    expect(result).toBeFalse();
    expect(routerSpy.navigate).toHaveBeenCalledWith(['/login']);
  });

  it('roleGuard should allow when role matches', () => {
    mockAuth.isAuthenticated = () => true;
    mockAuth.role = () => 'ADMIN';
    const guard = roleGuard(['ADMIN', 'MANAGER']);
    const result = TestBed.runInInjectionContext(() => guard({} as any, {} as any));
    expect(result).toBeTrue();
  });
});
