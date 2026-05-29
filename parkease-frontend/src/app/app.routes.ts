import { Routes } from '@angular/router';
import { authGuard, roleGuard } from './core/guards/auth.guard';

export const routes: Routes = [
  { path: '', loadComponent: () => import('./pages/landing/landing.component').then(m => m.LandingComponent) },
  { path: 'login', loadComponent: () => import('./pages/auth/login/login.component').then(m => m.LoginComponent) },
  { path: 'register', loadComponent: () => import('./pages/auth/register/register.component').then(m => m.RegisterComponent) },
  { path: 'oauth2/redirect', loadComponent: () => import('./pages/auth/oauth-redirect/oauth-redirect.component').then(m => m.OAuthRedirectComponent) },

  // DRIVER
  {
    path: 'driver',
    canActivate: [roleGuard(['DRIVER'])],
    children: [
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
      { path: 'dashboard', loadComponent: () => import('./pages/driver/dashboard/dashboard.component').then(m => m.DriverDashboardComponent) },
      { path: 'search', loadComponent: () => import('./pages/driver/search-lots/search-lots.component').then(m => m.SearchLotsComponent) },
      { path: 'lots/:id', loadComponent: () => import('./pages/driver/lot-detail/lot-detail.component').then(m => m.LotDetailComponent) },
      { path: 'bookings', loadComponent: () => import('./pages/driver/my-bookings/my-bookings.component').then(m => m.MyBookingsComponent) },
      { path: 'vehicles', loadComponent: () => import('./pages/driver/my-vehicles/my-vehicles.component').then(m => m.MyVehiclesComponent) },
      { path: 'payments', loadComponent: () => import('./pages/driver/payments/payments.component').then(m => m.PaymentsComponent) }
    ]
  },

  // MANAGER
  {
    path: 'manager',
    canActivate: [roleGuard(['MANAGER'])],
    children: [
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
      { path: 'dashboard', loadComponent: () => import('./pages/manager/dashboard/dashboard.component').then(m => m.ManagerDashboardComponent) },
      { path: 'lots', loadComponent: () => import('./pages/manager/my-lots/my-lots.component').then(m => m.MyLotsComponent) },
      { path: 'lots/:id/spots', loadComponent: () => import('./pages/manager/lot-spots/lot-spots.component').then(m => m.LotSpotsComponent) },
      { path: 'bookings', loadComponent: () => import('./pages/manager/bookings/bookings.component').then(m => m.ManagerBookingsComponent) },
      { path: 'analytics', loadComponent: () => import('./pages/manager/analytics/analytics.component').then(m => m.ManagerAnalyticsComponent) }
    ]
  },

  // ADMIN
  {
    path: 'admin',
    canActivate: [roleGuard(['ADMIN'])],
    children: [
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
      { path: 'dashboard', loadComponent: () => import('./pages/admin/dashboard/dashboard.component').then(m => m.AdminDashboardComponent) },
      { path: 'users', loadComponent: () => import('./pages/admin/users/users.component').then(m => m.AdminUsersComponent) },
      { path: 'lots-approval', loadComponent: () => import('./pages/admin/lots-approval/lots-approval.component').then(m => m.LotsApprovalComponent) },
      { path: 'all-bookings', loadComponent: () => import('./pages/admin/all-bookings/all-bookings.component').then(m => m.AllBookingsComponent) },
      { path: 'analytics', loadComponent: () => import('./pages/admin/analytics/analytics.component').then(m => m.AdminAnalyticsComponent) }
    ]
  },

  { path: 'profile', canActivate: [authGuard], loadComponent: () => import('./pages/profile/profile.component').then(m => m.ProfileComponent) },
  { path: 'notifications', canActivate: [authGuard], loadComponent: () => import('./pages/notifications/notifications.component').then(m => m.NotificationsComponent) },
  { path: '**', redirectTo: '' }
];
