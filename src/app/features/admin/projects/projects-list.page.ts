import { DatePipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ProjectService } from '../../../core/services/project.service';
import { ConfirmService } from '../../../core/services/confirm.service';
import { ToastService } from '../../../core/services/toast.service';
import { Project } from '../../../core/models';
import { BadgeComponent } from '../../../shared/components/badge/badge.component';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state.component';
import { IconComponent } from '../../../shared/components/icon/icon.component';
import { ProgressBarComponent } from '../../../shared/components/progress-bar/progress-bar.component';

@Component({
  selector: 'app-projects-list-page',
  imports: [RouterLink, DatePipe, BadgeComponent, EmptyStateComponent, IconComponent, ProgressBarComponent],
  template: `
    <div class="page-head">
      <div>
        <h1>Projects</h1>
        <p class="muted">Create projects and keep residents informed about progress.</p>
      </div>
      <a routerLink="/admin/projects/new" class="btn btn--primary"><app-icon name="plus" /> New project</a>
    </div>

    <section class="card card--pad">
      @if (projects.all().length) {
        <div class="table-wrap">
          <table class="table table--stack">
            <thead>
              <tr><th>Project</th><th>Category</th><th>Status</th><th>Progress</th><th>Expected</th><th><span class="sr-only">Actions</span></th></tr>
            </thead>
            <tbody>
              @for (p of projects.all(); track p.id) {
                <tr>
                  <td data-label="Project" class="name">
                    <a [routerLink]="['/admin/projects', p.id]" class="link-reset"><strong>{{ p.title }}</strong></a>
                    <span class="small muted">{{ p.location }}</span>
                    @if (p.isDemo) { <span class="badge badge--demo tag">Demo</span> }
                  </td>
                  <td data-label="Category"><app-badge kind="projectCategory" [value]="p.category" /></td>
                  <td data-label="Status"><app-badge kind="projectStatus" [value]="p.status" /></td>
                  <td data-label="Progress" class="prog">
                    <app-progress-bar [value]="p.progress" [tone]="p.status === 'delayed' ? 'danger' : 'success'" [label]="'Progress for ' + p.title" />
                    <span class="small">{{ p.progress }}%</span>
                  </td>
                  <td data-label="Expected">{{ p.expectedCompletion | date: 'd MMM y' }}</td>
                  <td class="actions">
                    <a [routerLink]="['/admin/projects', p.id]" class="btn btn--secondary btn--sm"><app-icon name="edit" /> Edit</a>
                    <button type="button" class="btn btn--ghost btn--sm danger" (click)="remove(p)" [attr.aria-label]="'Delete ' + p.title"><app-icon name="trash" /></button>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      } @else {
        <app-empty-state icon="tool" title="No projects yet" message="Create your first project to share progress with residents.">
          <a routerLink="/admin/projects/new" class="btn btn--primary">New project</a>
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
    .prog {
      min-width: 8rem;
    }
    .prog app-progress-bar {
      margin-bottom: 0.2rem;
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
export class ProjectsListPage {
  protected readonly projects = inject(ProjectService);
  private readonly confirm = inject(ConfirmService);
  private readonly toast = inject(ToastService);

  protected async remove(p: Project): Promise<void> {
    const ok = await this.confirm.ask({
      title: 'Delete this project?',
      message: `"${p.title}" and its milestones and updates will be removed.`,
      confirmLabel: 'Delete project',
      danger: true
    });
    if (ok) {
      this.projects.delete(p.id);
      this.toast.success('Project deleted.');
    }
  }
}
