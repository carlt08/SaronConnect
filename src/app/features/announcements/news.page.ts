import { Component, computed, inject, signal } from '@angular/core';
import { ANNOUNCEMENT_CATEGORIES } from '../../core/config/labels.config';
import { AnnouncementService } from '../../core/services/announcement.service';
import { AnnouncementCardComponent } from '../../shared/components/announcement-card/announcement-card.component';
import { EmptyStateComponent } from '../../shared/components/empty-state/empty-state.component';
import { PageHeaderComponent } from '../../shared/components/page-header/page-header.component';

@Component({
  selector: 'app-news-page',
  imports: [PageHeaderComponent, AnnouncementCardComponent, EmptyStateComponent],
  template: `
    <app-page-header
      eyebrow="News & Notices"
      title="Community noticeboard"
      subtitle="Meetings, service interruptions, road works, events and development updates."
    />

    <section class="section">
      <div class="container stack">
        <div class="chips" role="group" aria-label="Filter by category">
          <button type="button" class="chip" [class.is-active]="!selected()" [attr.aria-pressed]="!selected()" (click)="selected.set('')">All</button>
          @for (c of categories(); track c.value) {
            <button type="button" class="chip" [class.is-active]="selected() === c.value" [attr.aria-pressed]="selected() === c.value" (click)="selected.set(c.value)">
              {{ c.label }}
            </button>
          }
        </div>

        <div class="grid grid--auto">
          @for (a of filtered(); track a.id) {
            <app-announcement-card [announcement]="a" />
          } @empty {
            <div class="card empty-wrap">
              <app-empty-state icon="megaphone" title="No notices in this category" message="Try another category or check back later." />
            </div>
          }
        </div>
      </div>
    </section>
  `,
  styles: `
    .chips {
      display: flex;
      flex-wrap: wrap;
      gap: 0.5rem;
    }
    .chip {
      font: inherit;
      font-weight: 600;
      font-size: 0.92rem;
      min-height: 2.6rem;
      padding: 0.4rem 1rem;
      border-radius: 999px;
      border: 1.5px solid var(--c-border);
      background: #fff;
      color: var(--c-navy);
      cursor: pointer;
    }
    .chip:hover {
      border-color: var(--c-green);
    }
    .chip.is-active {
      background: var(--c-green);
      border-color: var(--c-green);
      color: #fff;
    }
    .empty-wrap {
      grid-column: 1 / -1;
    }
  `
})
export class NewsPage {
  private readonly announcements = inject(AnnouncementService);
  protected readonly selected = signal('');

  protected readonly categories = computed(() => {
    const present = new Set(this.announcements.active().map((a) => a.category));
    return ANNOUNCEMENT_CATEGORIES.filter((c) => present.has(c.value));
  });

  protected readonly filtered = computed(() => this.announcements.active().filter((a) => !this.selected() || a.category === this.selected()));
}
