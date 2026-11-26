import { Signal, computed } from '@angular/core';
import { Notification, NotificationType } from '../models';

/** The staff notification bell. Implemented by DemoNotificationService and ApiNotificationService. */
export abstract class NotificationService {
  abstract readonly all: Signal<Notification[]>;
  readonly unreadCount = computed(() => this.all().filter((n) => !n.read).length);

  abstract push(input: { type: NotificationType; title: string; message: string; link?: string }): void;
  abstract markRead(id: string): void;
  abstract markAllRead(): void;
}
