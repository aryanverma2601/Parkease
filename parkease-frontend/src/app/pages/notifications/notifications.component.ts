import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { NavbarComponent } from '../../shared/components/navbar.component';
import { AuthService } from '../../core/services/auth.service';
import { NotificationService } from '../../core/services/notification.service';
import { Notification as AppNotification } from '../../core/models';

@Component({
  selector: 'app-notifications',
  standalone: true,
  imports: [CommonModule, NavbarComponent],
  template: `
    <app-navbar></app-navbar>
    <div class="container" style="padding: 48px 24px;">
      <div class="page-head">
        <div>
          <span class="eyebrow">ACCOUNT</span>
          <h1 class="display-2 mt-2">Notifications</h1>
        </div>
        <div class="head-actions">
          <button class="btn btn-ghost btn-sm" [class.active]="filter() === 'ALL'" (click)="filter.set('ALL')">All</button>
          <button class="btn btn-ghost btn-sm" [class.active]="filter() === 'UNREAD'" (click)="filter.set('UNREAD')">
            Unread ({{ unreadCount() }})
          </button>
          <button class="btn btn-primary btn-sm" (click)="markAllRead()" [disabled]="unreadCount() === 0">Mark All Read</button>
        </div>
      </div>

      @if (msg()) { <div class="alert alert-success mt-4">{{ msg() }}</div> }
      @if (err()) { <div class="alert alert-error mt-4">{{ err() }}</div> }

      <div class="notification-list mt-6">
        @if (loading()) {
          <div class="card flex items-center gap-3"><span class="spinner"></span> Loading notifications...</div>
        } @else if (visibleNotifications().length === 0) {
          <div class="card empty-state">
            <strong>No notifications</strong>
            <span class="muted">Updates about bookings, payments, lots, and system alerts will appear here.</span>
          </div>
        }

        @for (n of visibleNotifications(); track n.notificationId) {
          <div class="notification-row" [class.unread]="!n.isRead">
            <div class="notification-main">
              <div class="notification-top">
                <span class="badge" [class]="badgeFor(n.type)">{{ n.type }}</span>
                <span class="muted small">{{ n.sentAt | date:'medium' }}</span>
              </div>
              <strong>{{ n.title }}</strong>
              <p>{{ n.message }}</p>
              @if (n.relatedType && n.relatedId) {
                <span class="related mono">{{ n.relatedType }} #{{ n.relatedId }}</span>
              }
            </div>
            <div class="notification-actions">
              @if (!n.isRead) {
                <button class="btn btn-ghost btn-sm" (click)="markRead(n)">Mark Read</button>
              }
              <button class="btn btn-ghost btn-sm" (click)="deleteNotification(n)">Delete</button>
            </div>
          </div>
        }
      </div>
    </div>
  `,
  styles: [`
    :host { display: block; background: #fafafa; min-height: 100vh; }
    .page-head { display: flex; justify-content: space-between; align-items: end; gap: 16px; flex-wrap: wrap; }
    .head-actions { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
    .head-actions .active { border-color: var(--ink); color: var(--ink); }
    .notification-list { display: flex; flex-direction: column; gap: 12px; }
    .notification-row {
      display: flex;
      justify-content: space-between;
      gap: 18px;
      padding: 20px;
      border: 1px solid var(--border);
      border-radius: var(--r-lg);
      background: var(--surface);
    }
    .notification-row.unread { border-color: var(--ink); box-shadow: inset 4px 0 0 var(--accent); }
    .notification-main { display: flex; flex-direction: column; gap: 8px; min-width: 0; }
    .notification-top { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
    .notification-main p { margin: 0; color: var(--ink-muted); line-height: 1.5; }
    .notification-actions { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
    .muted { color: var(--ink-muted); }
    .small { font-size: 0.85rem; }
    .related {
      color: var(--ink-muted);
      font-size: 0.78rem;
      letter-spacing: 0.02em;
    }
    .empty-state { display: flex; flex-direction: column; gap: 6px; }
    @media (max-width: 700px) {
      .notification-row { flex-direction: column; }
      .notification-actions { justify-content: flex-start; }
    }
  `]
})
export class NotificationsComponent implements OnInit {
  private auth = inject(AuthService);
  private notifications = inject(NotificationService);

  items = signal<AppNotification[]>([]);
  filter = signal<'ALL' | 'UNREAD'>('ALL');
  loading = signal(true);
  msg = signal<string | null>(null);
  err = signal<string | null>(null);

  unreadCount = computed(() => this.items().filter(n => !n.isRead).length);
  visibleNotifications = computed(() => {
    const all = this.items();
    return this.filter() === 'UNREAD' ? all.filter(n => !n.isRead) : all;
  });

  ngOnInit() {
    this.refresh();
  }

  refresh() {
    const userId = this.auth.currentUser()?.userId;
    if (!userId) {
      this.loading.set(false);
      return;
    }
    this.loading.set(true);
    this.notifications.getByRecipient(userId).subscribe({
      next: (items) => {
        this.items.set(items);
        this.loading.set(false);
      },
      error: () => {
        this.err.set('Could not load notifications.');
        this.loading.set(false);
      }
    });
  }

  markRead(notification: AppNotification) {
    if (!notification.notificationId) return;
    this.notifications.markRead(notification.notificationId).subscribe({
      next: () => {
        this.items.update(items => items.map(item =>
          item.notificationId === notification.notificationId ? { ...item, isRead: true } : item
        ));
      },
      error: () => this.err.set('Could not mark notification as read.')
    });
  }

  markAllRead() {
    const userId = this.auth.currentUser()?.userId;
    if (!userId) return;
    this.notifications.markAllRead(userId).subscribe({
      next: () => {
        this.items.update(items => items.map(item => ({ ...item, isRead: true })));
        this.msg.set('All notifications marked as read.');
      },
      error: () => this.err.set('Could not mark notifications as read.')
    });
  }

  deleteNotification(notification: AppNotification) {
    if (!notification.notificationId) return;
    this.notifications.delete(notification.notificationId).subscribe({
      next: () => {
        this.items.update(items => items.filter(item => item.notificationId !== notification.notificationId));
      },
      error: () => this.err.set('Could not delete notification.')
    });
  }

  badgeFor(type: AppNotification['type']) {
    return type === 'PAYMENT' ? 'badge-success'
         : type === 'EXPIRY' ? 'badge-warning'
         : type === 'CHECKOUT' ? 'badge-neutral'
         : type === 'SYSTEM' ? 'badge-info'
         : 'badge-info';
  }
}
