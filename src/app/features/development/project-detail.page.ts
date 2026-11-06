import { DatePipe } from '@angular/common';
import { Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IMAGES } from '../../core/config/images.config';
import { ProjectService } from '../../core/services/project.service';
import { BadgeComponent } from '../../shared/components/badge/badge.component';
import { EmptyStateComponent } from '../../shared/components/empty-state/empty-state.component';
import { IconComponent } from '../../shared/components/icon/icon.component';
import { ProgressBarComponent } from '../../shared/components/progress-bar/progress-bar.component';
import { SafeImageComponent } from '../../shared/components/safe-image/safe-image.component';

@Component({
  selector: 'app-project-detail-page',
  imports: [RouterLink, DatePipe, BadgeComponent, IconComponent, ProgressBarComponent, SafeImageComponent, EmptyStateComponent],
  templateUrl: './project-detail.page.html',
  styleUrl: './project-detail.page.scss'
})
export class ProjectDetailPage {
  private readonly projects = inject(ProjectService);
  readonly id = input.required<string>();

  protected readonly project = computed(() => this.projects.getById(this.id()));
  protected readonly fallback = IMAGES.placeholders.project;
  protected readonly completedMilestones = computed(() => this.project()?.milestones.filter((m) => m.completed).length ?? 0);
  protected readonly sortedMilestones = computed(() => [...(this.project()?.milestones ?? [])].sort((a, b) => a.targetDate.localeCompare(b.targetDate)));
}
