import { Injectable, computed, inject } from '@angular/core';
import { Announcement, AnnouncementInput } from '../models';
import { newId } from '../../shared/utilities/ids';
import { todayDateOnly } from '../../shared/utilities/dates';
import { DemoDataService } from './demo-data.service';

const PRIORITY_RANK = { urgent: 0, important: 1, normal: 2 } as const;

export function isAnnouncementActive(a: Announcement, today = todayDateOnly()): boolean {
  return a.published && (!a.expiresAt || a.expiresAt >= today);
}

@Injectable({ providedIn: 'root' })
export class AnnouncementService {
  private readonly data = inject(DemoDataService);

  /** Everything, for the councillor. */
  readonly all = computed(() => [...this.data.announcements.value()].sort((a, b) => b.publishedAt.localeCompare(a.publishedAt)));

  /** Published and not expired, for residents. Urgent notices first, then newest. */
  readonly active = computed(() =>
    this.all()
      .filter((a) => isAnnouncementActive(a))
      .sort((a, b) => PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority] || b.publishedAt.localeCompare(a.publishedAt))
  );

  getById(id: string): Announcement | undefined {
    return this.all().find((a) => a.id === id);
  }

  getPublicById(id: string): Announcement | undefined {
    const found = this.getById(id);
    return found && isAnnouncementActive(found) ? found : undefined;
  }

  create(input: AnnouncementInput, publish: boolean): Announcement {
    const announcement: Announcement = {
      ...input,
      id: newId('ann'),
      publishedAt: new Date().toISOString(),
      published: publish,
      isDemo: false
    };
    this.data.announcements.update((list) => [announcement, ...list]);
    return announcement;
  }

  update(id: string, input: Partial<AnnouncementInput>): void {
    this.mutate(id, (a) => ({ ...a, ...input }));
  }

  setPublished(id: string, published: boolean): void {
    this.mutate(id, (a) => ({ ...a, published, publishedAt: published && !a.published ? new Date().toISOString() : a.publishedAt }));
  }

  delete(id: string): void {
    this.data.announcements.update((list) => list.filter((a) => a.id !== id));
  }

  private mutate(id: string, fn: (a: Announcement) => Announcement): void {
    this.data.announcements.update((list) => list.map((a) => (a.id === id ? fn(a) : a)));
  }
}
