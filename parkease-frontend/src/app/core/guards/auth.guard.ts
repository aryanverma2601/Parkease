import { CanActivateFn, Router } from '@angular/router';
import { inject } from '@angular/core';
import { AuthService } from '../services/auth.service';

export const authGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  if (!auth.isAuthenticated()) {
    router.navigate(['/login']);
    return false;
  }
  return true;
};

export const roleGuard = (allowed: ('DRIVER' | 'MANAGER' | 'ADMIN')[]): CanActivateFn => () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const role = auth.role();
  if (!auth.isAuthenticated() || !role || !allowed.includes(role)) {
    router.navigate(['/login']);
    return false;
  }
  return true;
};
