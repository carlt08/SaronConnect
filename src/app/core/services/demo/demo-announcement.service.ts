import { Injectable, inject } from '@angular/core';
import { Observable, of } from 'rxjs';
import { Announcement, AnnouncementInput } from '../../models';
import { newId } from '../../../shared/utilities/ids';
import { AnnouncementService } from '../announcement.service';
import { DemoDataService } from '../demo-data.service';

@Injectable()
export class DemoAnnouncementService extends AnnouncementService {
  private readonly data = inject(DemoDataService);

  protected readonly items = this.data.announcements.value;

  load(): Observable<unknown> {
    return of(true);
  }

  create(input: AnnouncementInput, publish: boolean): Observable<Announcement> {
    const announcement: Announcement = {
      ...input,
      id: newId('ann'),
      publishedAt: new Date().toISOString(),
      published: publish,
      isDemo: false
    };
    this.data.announcements.update((list) => [announcement, ...list]);
    return of(announcement);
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
