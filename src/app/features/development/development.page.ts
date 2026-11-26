import { Component, computed, inject, signal } from '@angular/core';
import { saronConfig } from '../../core/config/saron.config';
import { PROJECT_CATEGORIES, PROJECT_STATUSES } from '../../core/config/labels.config';
import { ProjectService } from '../../core/services/project.service';
import { EmptyStateComponent } from '../../shared/components/empty-state/empty-state.component';
import { IconComponent } from '../../shared/components/icon/icon.component';
import { PageHeaderComponent } from '../../shared/components/page-header/page-header.component';
import { ProjectCardComponent } from '../../shared/components/project-card/project-card.component';

@Component({
  selector: 'app-development-page',
  imports: [PageHeaderComponent, ProjectCardComponent, EmptyStateComponent, IconComponent],
  template: `
    <app-page-header
      eyebrow="Development"
      title="Projects shaping Saron"
      subtitle="Follow progress, milestones and updates on local improvement projects."
    />

    <section class="section">
      <div class="container stack">
        @if (demoMode) {
          <div class="alert alert--warning" role="note">
            <app-icon name="alert-triangle" />
            <div>
              <strong>Demonstration projects.</strong> The projects below are sample records that show how SaronConnect can share progress. They are not approved or funded municipal projects.
            </div>
          </div>
        }

        <div class="filters">
          <div class="field">
            <label class="field__label" for="status">Status</label>
            <select id="status" class="select" (change)="status.set(value($event))">
              <option value="">All statuses</option>
              @for (s of statuses; track s.value) {
                <option [value]="s.value">{{ s.label }}</option>
              }
            </select>
          </div>
          <div class="field">
            <label class="field__label" for="category">Category</label>
            <select id="category" class="select" (change)="category.set(value($event))">
              <option value="">All categories</option>
              @for (c of categories; track c.value) {
                <option [value]="c.value">{{ c.label }}</option>
              }
            </select>
          </div>
        </div>

        <div class="grid grid--auto">
          @for (p of filtered(); track p.id) {
            <app-project-card [project]="p" />
          } @empty {
            <div class="card empty-wrap">
              <app-empty-state title="No projects match these filters" message="Try choosing a different status or category." />
            </div>
          }
        </div>
      </div>
    </section>
  `,
  styles: `
    .filters {
      display: grid;
      gap: 0 1rem;
      grid-template-columns: 1fr;
      max-width: 36rem;
    }
    .empty-wrap {
      grid-column: 1 / -1;
    }
    @media (min-width: 600px) {
      .filters {
        grid-template-columns: 1fr 1fr;
      }
    }
  `
})
export class DevelopmentPage {
  protected readonly demoMode = saronConfig.demoMode;
  private readonly projects = inject(ProjectService);
  protected readonly statuses = PROJECT_STATUSES;
  protected readonly categories = PROJECT_CATEGORIES;

  protected readonly status = signal('');
  protected readonly category = signal('');

  protected readonly filtered = computed(() =>
    this.projects
      .all()
      .filter((p) => (!this.status() || p.status === this.status()) && (!this.category() || p.category === this.category()))
  );

  protected value(event: Event): string {
    return (event.target as HTMLSelectElement).value;
  }
}
