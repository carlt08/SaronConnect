import { DatePipe } from '@angular/common';
import { Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { AbstractControl, NonNullableFormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { IMAGES } from '../../../core/config/images.config';
import { PROJECT_CATEGORIES, PROJECT_STATUSES } from '../../../core/config/labels.config';
import { ProjectCategory, ProjectStatus } from '../../../core/models';
import { ProjectService } from '../../../core/services/project.service';
import { ToastService } from '../../../core/services/toast.service';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state.component';
import { IconComponent } from '../../../shared/components/icon/icon.component';
import { dateOnlyFromNow } from '../../../shared/utilities/dates';

function datesInOrder(group: AbstractControl): ValidationErrors | null {
  const start = group.get('startDate')?.value as string;
  const end = group.get('expectedCompletion')?.value as string;
  return start && end && end < start ? { dateOrder: true } : null;
}

@Component({
  selector: 'app-project-form-page',
  imports: [ReactiveFormsModule, RouterLink, DatePipe, EmptyStateComponent, IconComponent],
  templateUrl: './project-form.page.html',
  styleUrl: './project-form.page.scss'
})
export class ProjectFormPage {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly projects = inject(ProjectService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);

  readonly id = input<string>();

  protected readonly statuses = PROJECT_STATUSES;
  protected readonly categories = PROJECT_CATEGORIES;
  protected readonly images = [
    { label: 'Road works', url: IMAGES.development.road },
    { label: 'Water infrastructure', url: IMAGES.development.water },
    { label: 'Community facility', url: IMAGES.development.facility },
    { label: 'Landscape / public space', url: IMAGES.discover.landscape },
    { label: 'Streetlights', url: IMAGES.cases.streetlight },
    { label: 'Community / sports', url: IMAGES.hero.community },
    { label: 'Generic project', url: IMAGES.placeholders.project }
  ];

  protected readonly project = computed(() => {
    const id = this.id();
    return id ? this.projects.getById(id) : undefined;
  });
  protected readonly isEdit = computed(() => !!this.id());
  protected readonly sortedMilestones = computed(() => [...(this.project()?.milestones ?? [])].sort((a, b) => a.targetDate.localeCompare(b.targetDate)));

  protected readonly submitted = signal(false);

  protected readonly form = this.fb.group(
    {
      title: ['', [Validators.required, Validators.minLength(5), Validators.maxLength(120)]],
      description: ['', [Validators.required, Validators.minLength(15), Validators.maxLength(800)]],
      location: ['', [Validators.required, Validators.maxLength(150)]],
      category: this.fb.control<ProjectCategory>('roads'),
      status: this.fb.control<ProjectStatus>('proposed'),
      progress: [0, [Validators.required, Validators.min(0), Validators.max(100)]],
      startDate: [dateOnlyFromNow(0), Validators.required],
      expectedCompletion: [dateOnlyFromNow(90), Validators.required],
      imageUrl: [IMAGES.placeholders.project]
    },
    { validators: datesInOrder }
  );

  protected readonly milestoneTitle = this.fb.control('', [Validators.required, Validators.maxLength(120)]);
  protected readonly milestoneDate = this.fb.control(dateOnlyFromNow(30), Validators.required);
  protected readonly updateMessage = this.fb.control('', [Validators.required, Validators.minLength(5), Validators.maxLength(500)]);

  constructor() {
    effect(() => {
      const id = this.id();
      untracked(() => {
        const p = id ? this.projects.getById(id) : undefined;
        if (!p) return;
        this.form.reset({
          title: p.title,
          description: p.description,
          location: p.location,
          category: p.category,
          status: p.status,
          progress: p.progress,
          startDate: p.startDate,
          expectedCompletion: p.expectedCompletion,
          imageUrl: p.imageUrl
        });
      });
    });
  }

  protected invalid(name: string): boolean {
    const c = this.form.get(name);
    return !!c && c.invalid && (c.touched || this.submitted());
  }

  protected save(): void {
    this.submitted.set(true);
    this.form.markAllAsTouched();
    if (this.form.invalid) return;
    const value = this.form.getRawValue();
    const input = { ...value, progress: Math.round(value.progress) };

    if (this.isEdit()) {
      this.projects.update(this.id() as string, input);
      this.toast.success('Project saved. Public pages are updated.');
    } else {
      this.projects.create(input).subscribe((created) => {
        this.toast.success('Project created. You can now add milestones and updates.');
        void this.router.navigate(['/admin/projects', created.id]);
      });
    }
  }

  protected addMilestone(): void {
    const p = this.project();
    if (!p) return;
    this.milestoneTitle.markAsTouched();
    if (this.milestoneTitle.invalid || this.milestoneDate.invalid) return;
    this.projects.addMilestone(p.id, this.milestoneTitle.value, this.milestoneDate.value);
    this.milestoneTitle.reset();
    this.toast.success('Milestone added.');
  }

  protected toggleMilestone(milestoneId: string): void {
    const p = this.project();
    if (p) this.projects.toggleMilestone(p.id, milestoneId);
  }

  protected removeMilestone(milestoneId: string): void {
    const p = this.project();
    if (p) this.projects.removeMilestone(p.id, milestoneId);
  }

  protected publishUpdate(): void {
    const p = this.project();
    if (!p) return;
    this.updateMessage.markAsTouched();
    if (this.updateMessage.invalid) return;
    this.projects.addPublicUpdate(p.id, this.updateMessage.value);
    this.updateMessage.reset();
    this.toast.success('Update published on the project page.');
  }
}
