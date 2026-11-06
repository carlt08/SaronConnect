import { DatePipe } from '@angular/common';
import { Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AnnouncementService } from '../../core/services/announcement.service';
import { BadgeComponent } from '../../shared/components/badge/badge.component';
import { EmptyStateComponent } from '../../shared/components/empty-state/empty-state.component';
import { IconComponent } from '../../shared/components/icon/icon.component';
import { SafeImageComponent } from '../../shared/components/safe-image/safe-image.component';
import { IMAGES } from '../../core/config/images.config';

@Component({
  selector: 'app-announcement-detail-page',
  imports: [RouterLink, DatePipe, BadgeComponent, IconComponent, SafeImageComponent, EmptyStateComponent],
  template: `
    <section class="section">
      <div class="container narrow stack">
        <a routerLink="/news" class="back"><app-icon name="arrow-left" /> All notices</a>

        @if (announcement(); as a) {
          <article class="stack">
            @if (a.imageUrl) {
              <app-safe-image class="img" [src]="a.imageUrl" [fallback]="fallback" [alt]="'Illustration for ' + a.title" [eager]="true" />
            }
            <header>
              <div class="row">
                <app-badge kind="announcementCategory" [value]="a.category" />
                @if (a.priority !== 'normal') {
                  <app-badge kind="announcementPriority" [value]="a.priority" />
                }
                @if (a.isDemo) {
                  <span class="badge badge--demo">Demonstration notice</span>
                }
              </div>
              <h1>{{ a.title }}</h1>
              <p class="muted meta">
                <app-icon name="calendar" /> Published {{ a.publishedAt | date: 'd MMMM y' }}
                @if (a.expiresAt) {
                  <span>&middot; Valid until {{ a.expiresAt | date: 'd MMMM y' }}</span>
                }
              </p>
            </header>
            <p class="lead">{{ a.summary }}</p>
            <p class="body">{{ a.body }}</p>
          </article>
        } @else {
          <div class="card">
            <app-empty-state icon="megaphone" title="Notice not available" message="It may have expired or been withdrawn.">
              <a routerLink="/news" class="btn btn--primary">View current notices</a>
            </app-empty-state>
          </div>
        }
      </div>
    </section>
  `,
  styles: `
    .narrow {
      max-width: 46rem;
    }
    .back {
      display: inline-flex;
      align-items: center;
      gap: 0.4rem;
      font-weight: 600;
      text-decoration: none;
    }
    .img {
      aspect-ratio: 16 / 8;
      border-radius: var(--radius-lg);
    }
    h1 {
      margin-top: 0.75rem;
      font-size: clamp(1.7rem, 5vw, 2.4rem);
    }
    .meta {
      display: flex;
      gap: 0.4rem;
      align-items: center;
      flex-wrap: wrap;
      margin: 0;
    }
    .body {
      white-space: pre-line;
    }
  `
})
export class AnnouncementDetailPage {
  private readonly announcements = inject(AnnouncementService);
  readonly id = input.required<string>();
  protected readonly announcement = computed(() => this.announcements.getPublicById(this.id()));
  protected readonly fallback = IMAGES.placeholders.community;
}
