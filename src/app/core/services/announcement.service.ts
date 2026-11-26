import { Signal, computed } from '@angular/core';
import { Observable } from 'rxjs';
import { Announcement, AnnouncementInput } from '../models';
import { todayDateOnly } from '../../shared/utilities/dates';

const PRIORITY_RANK = { urgent: 0, important: 1, normal: 2 } as const;

export function isAnnouncementActive(a: Announcement, today = todayDateOnly()): boolean {
  return a.published && (!a.expiresAt || a.expiresAt >= today);
}

/** Community notices. Implemented by DemoAnnouncementService and ApiAnnouncementService. */
export abstract class AnnouncementService {
  protected abstract readonly items: Signal<Announcement[]>;

  /** Everything loaded, newest first (drafts included for staff). */
  readonly all = computed(() => [...this.items()].sort((a, b) => b.publishedAt.localeCompare(a.publishedAt)));

  /** Published and not expired, for residents. Urgent notices first, then newest. */
  readonly active = computed(() =>
    this.all()
      .filter((a) => isAnnouncementActive(a))
      .sort((a, b) => PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority] || b.publishedAt.localeCompare(a.publishedAt))
  );

  /** Loads the full list for staff (API mode includes drafts). */
  abstract load(): Observable<unknown>;
  abstract create(input: AnnouncementInput, publish: boolean): Observable<Announcement>;
  abstract update(id: string, input: Partial<AnnouncementInput>): void;
  abstract setPublished(id: string, published: boolean): void;
  abstract delete(id: string): void;

  getById(id: string): Announcement | undefined {
    return this.all().find((a) => a.id === id);
  }

  getPublicById(id: string): Announcement | undefined {
    const found = this.getById(id);
    return found && isAnnouncementActive(found) ? found : undefined;
  }
}
