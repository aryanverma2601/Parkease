import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { NavbarComponent } from '../../../shared/components/navbar.component';
import { environment } from '../../../../environments/environment';
import { User } from '../../../core/models';

@Component({
  selector: 'app-admin-users',
  standalone: true,
  imports: [CommonModule, NavbarComponent],
  template: `
    <app-navbar></app-navbar>
    <div class="container" style="padding: 48px 24px;">
      <span class="eyebrow">ADMIN · USERS</span>
      <h1 class="display-2 mt-2">Platform Users</h1>

      @if (msg()) { <div class="alert alert-success mt-4">{{ msg() }}</div> }
      @if (err()) { <div class="alert alert-error mt-4">{{ err() }}</div> }

      <div class="filters mt-6">
        <button [class.active]="filter()==='ALL'" (click)="filter.set('ALL')">All ({{ users().length }})</button>
        <button [class.active]="filter()==='DRIVER'" (click)="filter.set('DRIVER')">Drivers</button>
        <button [class.active]="filter()==='MANAGER'" (click)="filter.set('MANAGER')">Managers</button>
        <button [class.active]="filter()==='ADMIN'" (click)="filter.set('ADMIN')">Admins</button>
      </div>

      <div class="table-wrap mt-6">
        <table>
          <thead>
            <tr><th>ID</th><th>Name</th><th>Email</th><th>Phone</th><th>Role</th><th>Status</th><th></th></tr>
          </thead>
          <tbody>
            @if (filtered().length === 0) {
              <tr><td colspan="7" class="muted" style="text-align:center; padding: 40px;">
                No users to show. The auth service may not expose a list endpoint — try registering a few users.
              </td></tr>
            }
            @for (u of filtered(); track u.userId) {
              <tr>
                <td class="mono small">#{{ u.userId }}</td>
                <td><strong>{{ u.fullName }}</strong></td>
                <td class="muted small">{{ u.email }}</td>
                <td class="mono small">{{ u.phone || '–' }}</td>
                <td>
                  <div class="role-control">
                    <span class="badge" [class]="roleBadge(u.role)">{{ u.role }}</span>
                    <select
                      aria-label="Change user role"
                      [value]="u.role"
                      [disabled]="savingRoleId() === u.userId"
                      (change)="changeRole(u, $event)">
                      <option value="DRIVER">Driver</option>
                      <option value="MANAGER">Manager</option>
                      <option value="ADMIN">Admin</option>
                    </select>
                  </div>
                </td>
                <td>
                  @if (u.isActive) { <span class="badge badge-success">ACTIVE</span> }
                  @else { <span class="badge badge-danger">SUSPENDED</span> }
                </td>
                <td>
                  @if (u.isActive) {
                    <button class="btn btn-ghost btn-sm" (click)="suspend(u)">Suspend</button>
                  }
                </td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    </div>
  `,
  styles: [`
    :host { display: block; background: #fafafa; min-height: 100vh; }
    .filters { display: flex; gap: 8px; flex-wrap: wrap; }
    .filters button { padding: 8px 16px; border-radius: 999px; border: 1px solid var(--border); background: var(--surface); font-size: 0.88rem; }
    .filters button.active { background: var(--ink); color: var(--surface); border-color: var(--ink); }
    .role-control { display: flex; align-items: center; gap: 10px; }
    .role-control select { min-width: 110px; padding: 7px 10px; border: 1px solid var(--border); border-radius: 8px; background: var(--surface); color: var(--ink); font: inherit; }
    .role-control select:disabled { opacity: 0.6; cursor: progress; }
    .muted { color: var(--ink-muted); }
    .small { font-size: 0.85rem; }
  `]
})
export class AdminUsersComponent implements OnInit {
  private http = inject(HttpClient);

  users = signal<User[]>([]);
  filter = signal<string>('ALL');
  msg = signal<string | null>(null);
  err = signal<string | null>(null);
  savingRoleId = signal<number | null>(null);

  filtered = () => {
    const f = this.filter();
    return f === 'ALL' ? this.users() : this.users().filter(u => u.role === f);
  };

  ngOnInit() { this.refresh(); }

  refresh() {
    // Try to fetch from auth service; if endpoint doesn't exist we'll show empty
    this.http.get<User[]>(`${environment.apiUrl}/auth/users`).subscribe({
      next: (users) => this.users.set(users),
      error: () => this.users.set([])
    });
  }

  suspend(u: User) {
    if (!confirm(`Suspend ${u.fullName}?`)) return;
    this.http.put(`${environment.apiUrl}/auth/deactivate/${u.userId}`, {}).subscribe({
      next: () => { this.msg.set(`${u.fullName} suspended.`); this.refresh(); },
      error: (e) => this.err.set(e.error?.error || 'Action failed')
    });
  }

  changeRole(u: User, event: Event) {
    const select = event.target as HTMLSelectElement;
    const role = select.value as User['role'];
    if (!u.userId || role === u.role) return;
    if (!confirm(`Change ${u.fullName}'s role from ${u.role} to ${role}?`)) {
      select.value = u.role;
      return;
    }

    this.savingRoleId.set(u.userId);
    this.err.set(null);
    this.http.put<User>(`${environment.apiUrl}/auth/users/${u.userId}/role`, { role }).subscribe({
      next: (updated) => {
        this.users.update(users => users.map(user => user.userId === updated.userId ? updated : user));
        this.msg.set(`${updated.fullName} is now ${updated.role}.`);
        this.savingRoleId.set(null);
      },
      error: (e) => {
        this.err.set(e.error?.error || 'Role update failed');
        this.savingRoleId.set(null);
        select.value = u.role;
      }
    });
  }

  roleBadge(role: string): string {
    return role === 'ADMIN' ? 'badge-warning'
         : role === 'MANAGER' ? 'badge-info'
         : 'badge-neutral';
  }
}
