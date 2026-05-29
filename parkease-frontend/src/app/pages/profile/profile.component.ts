import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { NavbarComponent } from '../../shared/components/navbar.component';
import { AuthService } from '../../core/services/auth.service';
import { User } from '../../core/models';

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [CommonModule, FormsModule, NavbarComponent],
  template: `
    <app-navbar></app-navbar>
    <div class="container" style="padding: 48px 24px; max-width: 720px;">
      <span class="eyebrow">YOUR PROFILE</span>
      <h1 class="display-2 mt-2">Account Settings</h1>

      @if (msg()) { <div class="alert alert-success mt-4">{{ msg() }}</div> }
      @if (err()) { <div class="alert alert-error mt-4">{{ err() }}</div> }

      <div class="profile-head card mt-6">
        <div class="avatar">{{ initials() }}</div>
        <div>
          <h2 class="heading-md">{{ user()?.fullName }}</h2>
          <span class="badge" [class]="roleBadge()">{{ user()?.role }}</span>
          <p class="muted small mt-2 mono">User ID #{{ user()?.userId }}</p>
        </div>
      </div>

      <div class="card mt-6">
        <h2 class="heading-md mb-4">Personal Information</h2>
        <div class="form-grid">
          <div class="field"><label>Full Name</label><input [(ngModel)]="form.fullName"></div>
          <div class="field"><label>Email</label><input type="email" [(ngModel)]="form.email"></div>
          <div class="field"><label>Phone</label><input [(ngModel)]="form.phone"></div>
          @if (user()?.role === 'DRIVER') {
            <div class="field"><label>Default Vehicle Plate</label><input [(ngModel)]="form.vehiclePlate"></div>
          }
        </div>
        <button class="btn btn-primary mt-4" (click)="save()">Save Changes</button>
      </div>

      <div class="card mt-6">
        <h2 class="heading-md mb-4">Change Password</h2>
        <div class="form-grid">
          <div class="field"><label>Current Password</label><input type="password" [(ngModel)]="oldPassword"></div>
          <div class="field"><label>New Password</label><input type="password" [(ngModel)]="newPassword"></div>
        </div>
        <button class="btn btn-primary mt-4" (click)="changePassword()">Update Password</button>
      </div>

      <div class="card danger mt-6">
        <h2 class="heading-md mb-4">Sign Out</h2>
        <p class="muted small mb-4">You'll need to sign in again on your next visit.</p>
        <button class="btn btn-danger" (click)="logout()">Sign out</button>
      </div>
    </div>
  `,
  styles: [`
    :host { display: block; background: #fafafa; min-height: 100vh; }
    .profile-head { display: flex; align-items: center; gap: 24px; }
    .avatar {
      width: 80px; height: 80px;
      background: var(--ink); color: var(--accent);
      display: grid; place-items: center;
      font-family: var(--font-display); font-size: 2rem; font-weight: 700;
      border-radius: 16px;
    }
    .form-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
    @media (max-width: 600px) { .form-grid { grid-template-columns: 1fr; } }
    .danger { border-color: rgba(255, 77, 109, 0.2); background: rgba(255, 77, 109, 0.03); }
    .muted { color: var(--ink-muted); }
    .small { font-size: 0.85rem; }
  `]
})
export class ProfileComponent implements OnInit {
  private auth = inject(AuthService);
  private router = inject(Router);

  user = () => this.auth.currentUser();
  msg = signal<string | null>(null);
  err = signal<string | null>(null);

  form: Partial<User> = {};
  oldPassword = '';
  newPassword = '';

  initials = () => {
    const u = this.user();
    if (!u) return '?';
    return u.fullName.split(' ').slice(0, 2).map(p => p[0]).join('').toUpperCase();
  };

  roleBadge = () => {
    const r = this.user()?.role;
    return r === 'ADMIN' ? 'badge-warning'
         : r === 'MANAGER' ? 'badge-info'
         : 'badge-neutral';
  };

  ngOnInit() {
    const u = this.user();
    if (u) this.form = { ...u };
  }

  save() {
    const id = this.user()?.userId;
    if (!id) return;
    this.auth.updateProfile(id, this.form).subscribe({
      next: () => { this.msg.set('Profile updated.'); this.err.set(null); },
      error: (e) => this.err.set(e.error?.error || 'Update failed')
    });
  }

  changePassword() {
    const id = this.user()?.userId;
    if (!id || !this.oldPassword || !this.newPassword) {
      this.err.set('Both fields are required');
      return;
    }
    this.auth.changePassword(id, this.oldPassword, this.newPassword).subscribe({
      next: () => {
        this.msg.set('Password updated. Please sign in again.');
        setTimeout(() => this.logout(), 1500);
      },
      error: (e) => this.err.set(e.error?.error || 'Password update failed')
    });
  }

  logout() {
    this.auth.logout();
    this.router.navigate(['/']);
  }
}
