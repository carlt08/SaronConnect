import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IMAGES } from '../../../core/config/images.config';
import { Announcement } from '../../../core/models';
import { BadgeComponent } from '../badge/badge.component';
import { IconComponent } from '../icon/icon.component';
import { SafeImageComponent } from '../safe-image/safe-image.component';

@Component({
  selector: 'app-announcement-card',
  imports: [RouterLink, DatePipe, BadgeComponent, IconComponent, SafeImageComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <article class="card card--interactive ann">
      <app-safe-image class="ann__img" [src]="announcement().imageUrl" [fallback]="fallback" [alt]="announcement().imageUrl ? 'Illustration for ' + announcement().title : ''" />
      <div class="ann__body">
        <div class="row">
          <app-badge kind="announcementCategory" [value]="announcement().category" />
          @if (announcement().priority !== 'normal') {
            <app-badge kind="announcementPriority" [value]="announcement().priority" />
          }
        </div>
        <h3><a [routerLink]="['/news', announcement().id]" class="link-reset ann__link">{{ announcement().title }}</a></h3>
        <p class="muted">{{ announcement().summary }}</p>
        <p class="ann__meta small muted">
          <app-icon name="calendar" /> {{ announcement().publishedAt | date: 'd MMM y' }}
          @if (announcement().expiresAt) {
            <span>&middot; Valid until {{ announcement().expiresAt | date: 'd MMM y' }}</span>
          }
        </p>
      </div>
    </article>
  `,
  styles: `
    :host {
      display: block;
    }
    .ann {
      height: 100%;
      overflow: hidden;
      display: flex;
      flex-direction: column;
      position: relative;
    }
    .ann__img {
      height: 9.5rem;
    }
    .ann__body {
      padding: 1rem 1.1rem 1.1rem;
      display: grid;
      gap: 0.5rem;
      align-content: start;
      flex: 1;
    }
    h3 {
      margin: 0;
    }
    p {
      margin: 0;
    }
    .ann__link::after {
      content: '';
      position: absolute;
      inset: 0;
    }
    .ann__meta {
      display: flex;
      align-items: center;
      gap: 0.35rem;
      flex-wrap: wrap;
    }
  `
})
export class AnnouncementCardComponent {
  readonly announcement = input.required<Announcement>();
  protected readonly fallback = IMAGES.placeholders.community;
}
