import { DatePipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Announcement } from '../../../core/models';
import { AnnouncementService, isAnnouncementActive } from '../../../core/services/announcement.service';
import { ConfirmService } from '../../../core/services/confirm.service';
import { ToastService } from '../../../core/services/toast.service';
import { BadgeComponent } from '../../../shared/components/badge/badge.component';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state.component';
import { IconComponent } from '../../../shared/components/icon/icon.component';
import { todayDateOnly } from '../../../shared/utilities/dates';

@Component({
  selector: 'app-announcements-list-page',
  imports: [RouterLink, DatePipe, BadgeComponent, EmptyStateComponent, IconComponent],
  template: `
    <div class="page-head">
      <div>
        <h1>Announcements</h1>
        <p class="muted">Publish notices for residents. Drafts and expired notices stay private.</p>
      </div>
      <a routerLink="/admin/announcements/new" class="btn btn--primary"><app-icon name="plus" /> New announcement</a>
    </div>

    <section class="card card--pad">
      @if (announcements.all().length) {
        <div class="table-wrap">
          <table class="table table--stack">
            <thead>
              <tr><th>Title</th><th>Category</th><th>Priority</th><th>Visibility</th><th>Published</th><th>Expires</th><th><span class="sr-only">Actions</span></th></tr>
            </thead>
            <tbody>
              @for (a of announcements.all(); track a.id) {
                <tr>
                  <td data-label="Title" class="name">
                    <a [routerLink]="['/admin/announcements', a.id]" class="link-reset"><strong>{{ a.title }}</strong></a>
                    @if (a.isDemo) { <span class="badge badge--demo tag">Demo</span> }
                  </td>
                  <td data-label="Category"><app-badge kind="announcementCategory" [value]="a.category" /></td>
                  <td data-label="Priority"><app-badge kind="announcementPriority" [value]="a.priority" /></td>
                  <td data-label="Visibility">
                    @if (!a.published) {
                      <span class="badge badge--warning">Draft</span>
                    } @else if (isExpired(a)) {
                      <span class="badge">Expired</span>
                    } @else {
                      <span class="badge badge--success">Live</span>
                    }
                  </td>
                  <td data-label="Published">{{ a.publishedAt | date: 'd MMM y' }}</td>
                  <td data-label="Expires">{{ a.expiresAt ? (a.expiresAt | date: 'd MMM y') : 'No expiry' }}</td>
                  <td class="actions">
                    <button type="button" class="btn btn--secondary btn--sm" (click)="togglePublished(a)">
                      <app-icon [name]="a.published ? 'eye-off' : 'eye'" /> {{ a.published ? 'Unpublish' : 'Publish' }}
                    </button>
                    <a [routerLink]="['/admin/announcements', a.id]" class="btn btn--secondary btn--sm"><app-icon name="edit" /> Edit</a>
                    <button type="button" class="btn btn--ghost btn--sm danger" (click)="remove(a)" [attr.aria-label]="'Delete ' + a.title"><app-icon name="trash" /></button>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      } @else {
        <app-empty-state icon="megaphone" title="No announcements yet" message="Create a notice to keep residents informed.">
          <a routerLink="/admin/announcements/new" class="btn btn--primary">New announcement</a>
        </app-empty-state>
      }
    </section>
  `,
  styles: `
    .name {
      display: grid;
      gap: 0.1rem;
      min-width: 12rem;
    }
    .tag {
      justify-self: start;
      font-size: 0.68rem;
      padding: 0.05rem 0.4rem;
    }
    .actions {
      white-space: nowrap;
      text-align: right;
    }
    .danger {
      color: var(--c-danger-text);
    }
  `
})
export class AnnouncementsListPage {
  protected readonly announcements = inject(AnnouncementService);
  private readonly confirm = inject(ConfirmService);
  private readonly toast = inject(ToastService);
  private readonly today = todayDateOnly();

  protected isExpired(a: Announcement): boolean {
    return a.published && !isAnnouncementActive(a, this.today);
  }

  protected togglePublished(a: Announcement): void {
    this.announcements.setPublished(a.id, !a.published);
    this.toast.success(a.published ? 'Announcement unpublished.' : 'Announcement published.');
  }

  protected async remove(a: Announcement): Promise<void> {
    const ok = await this.confirm.ask({
      title: 'Delete this announcement?',
      message: `"${a.title}" will be removed permanently.`,
      confirmLabel: 'Delete announcement',
      danger: true
    });
    if (ok) {
      this.announcements.delete(a.id);
      this.toast.success('Announcement deleted.');
    }
  }
}
