import { Injectable, computed, inject } from '@angular/core';
import { Notification, NotificationType } from '../models';
import { newId } from '../../shared/utilities/ids';
import { DemoDataService } from './demo-data.service';

@Injectable({ providedIn: 'root' })
export class NotificationService {
  private readonly data = inject(DemoDataService);

  readonly all = this.data.notifications.value;
  readonly unreadCount = computed(() => this.all().filter((n) => !n.read).length);

  push(input: { type: NotificationType; title: string; message: string; link?: string }): void {
    const notification: Notification = { id: newId('notif'), createdAt: new Date().toISOString(), read: false, ...input };
    this.data.notifications.update((list) => [notification, ...list].slice(0, 50));
  }

  markRead(id: string): void {
    this.data.notifications.update((list) => list.map((n) => (n.id === id ? { ...n, read: true } : n)));
  }

  markAllRead(): void {
    this.data.notifications.update((list) => list.map((n) => ({ ...n, read: true })));
  }
}
