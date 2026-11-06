import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IMAGES } from '../../core/config/images.config';
import { AnnouncementService } from '../../core/services/announcement.service';
import { AnnouncementCardComponent } from '../../shared/components/announcement-card/announcement-card.component';
import { IconComponent } from '../../shared/components/icon/icon.component';
import { PageHeaderComponent } from '../../shared/components/page-header/page-header.component';
import { SafeImageComponent } from '../../shared/components/safe-image/safe-image.component';

@Component({
  selector: 'app-community-page',
  imports: [RouterLink, PageHeaderComponent, IconComponent, SafeImageComponent, AnnouncementCardComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-header
      eyebrow="Community"
      title="Saron works best when we work together"
      subtitle="Find out what is happening, how to get involved and how your voice reaches the ward office."
    />

    <section class="section">
      <div class="container two">
        <app-safe-image class="two__img" [src]="images.hero.community" alt="Placeholder illustration of neighbours gathering together" />
        <div>
          <h2>Be part of it</h2>
          <p class="lead">Strong communities are built by people who show up for each other.</p>
          <ul class="ways">
            @for (way of ways; track way.title) {
              <li>
                <span class="kpi__icon"><app-icon [name]="way.icon" /></span>
                <span><strong>{{ way.title }}</strong><br /><span class="muted">{{ way.text }}</span></span>
              </li>
            }
          </ul>
        </div>
      </div>
    </section>

    <section class="section section--white">
      <div class="container">
        <div class="section__head section__head--row">
          <div>
            <p class="eyebrow">Coming up</p>
            <h2>Meetings, events and clean-ups</h2>
          </div>
          <a routerLink="/news" class="btn btn--secondary btn--sm">All notices</a>
        </div>
        <div class="grid grid--auto">
          @for (a of events(); track a.id) {
            <app-announcement-card [announcement]="a" />
          } @empty {
            <p class="muted">No upcoming events right now. Check back soon.</p>
          }
        </div>
      </div>
    </section>

    <section class="section">
      <div class="container">
        <div class="card card--pad band">
          <div>
            <h2>Local groups and organisations</h2>
            <p class="muted">
              Churches, schools, clubs and civic groups are the heart of Saron. A directory with verified details is being prepared. In the meantime see the Discover page.
            </p>
          </div>
          <a routerLink="/discover" class="btn btn--primary">Explore the directory</a>
        </div>
      </div>
    </section>
  `,
  styles: `
    .two {
      display: grid;
      gap: 2rem;
    }
    .two__img {
      border-radius: var(--radius-lg);
      aspect-ratio: 3 / 2;
    }
    .ways {
      list-style: none;
      padding: 0;
      margin: 1.25rem 0 0;
      display: grid;
      gap: 1rem;
    }
    .ways li {
      display: flex;
      gap: 0.9rem;
      align-items: flex-start;
    }
    .band {
      display: flex;
      flex-wrap: wrap;
      gap: 1rem;
      align-items: center;
      justify-content: space-between;
    }
    .band h2,
    .band p {
      margin-bottom: 0.3rem;
    }
    @media (min-width: 900px) {
      .two {
        grid-template-columns: 1fr 1fr;
        align-items: center;
        gap: 3rem;
      }
    }
  `
})
export class CommunityPage {
  private readonly announcements = inject(AnnouncementService);
  protected readonly images = IMAGES;

  protected readonly events = computed(() =>
    this.announcements.active().filter((a) => ['meeting', 'event', 'cleanup'].includes(a.category)).slice(0, 3)
  );

  protected readonly ways = [
    { icon: 'megaphone', title: 'Stay informed', text: 'Read community notices and service updates in one place.' },
    { icon: 'message', title: 'Be heard', text: 'Ask the ward councillor to follow up on issues that affect your street.' },
    { icon: 'trending-up', title: 'See progress', text: 'Follow your request and the development projects around Saron.' },
    { icon: 'users', title: 'Show up', text: 'Join ward meetings and community clean-ups.' }
  ];
}
