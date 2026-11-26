import { Component, computed, effect, inject, input, untracked } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { IMAGES } from '../../../core/config/images.config';
import { ANNOUNCEMENT_CATEGORIES, ANNOUNCEMENT_PRIORITIES } from '../../../core/config/labels.config';
import { AnnouncementCategory, AnnouncementPriority } from '../../../core/models';
import { AnnouncementService } from '../../../core/services/announcement.service';
import { ToastService } from '../../../core/services/toast.service';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state.component';
import { IconComponent } from '../../../shared/components/icon/icon.component';

@Component({
  selector: 'app-announcement-form-page',
  imports: [ReactiveFormsModule, RouterLink, EmptyStateComponent, IconComponent],
  template: `
    <a routerLink="/admin/announcements" class="back"><app-icon name="arrow-left" /> All announcements</a>

    @if (isEdit() && !announcement()) {
      <div class="card">
        <app-empty-state icon="megaphone" title="Announcement not found" message="It may have been deleted or the demo data was reset.">
          <a routerLink="/admin/announcements" class="btn btn--primary">Back to announcements</a>
        </app-empty-state>
      </div>
    } @else {
      <div class="page-head">
        <div>
          <h1>{{ isEdit() ? 'Edit announcement' : 'New announcement' }}</h1>
          <p class="muted">Residents only see announcements that are published and not expired.</p>
        </div>
        @if (announcement(); as a) {
          <button type="button" class="btn btn--secondary btn--sm" (click)="togglePublished()">
            <app-icon [name]="a.published ? 'eye-off' : 'eye'" /> {{ a.published ? 'Unpublish' : 'Publish' }}
          </button>
        }
      </div>

      <form class="card card--pad narrow" [formGroup]="form" (ngSubmit)="save()" novalidate>
        <div class="field" [class.field--invalid]="invalid('title')">
          <label class="field__label" for="title">Title <span class="req">*</span></label>
          <input id="title" class="input" type="text" formControlName="title" maxlength="120" />
          @if (invalid('title')) { <span class="field__error" role="alert">Enter a title of at least 5 characters.</span> }
        </div>

        <div class="form-row form-row--2">
          <div class="field">
            <label class="field__label" for="category">Category</label>
            <select id="category" class="select" formControlName="category">
              @for (c of categories; track c.value) { <option [value]="c.value">{{ c.label }}</option> }
            </select>
          </div>
          <div class="field">
            <label class="field__label" for="priority">Priority</label>
            <select id="priority" class="select" formControlName="priority">
              @for (p of priorities; track p.value) { <option [value]="p.value">{{ p.label }}</option> }
            </select>
          </div>
        </div>

        <div class="field" [class.field--invalid]="invalid('summary')">
          <label class="field__label" for="summary">Short summary <span class="req">*</span></label>
          <input id="summary" class="input" type="text" formControlName="summary" maxlength="200" />
          <span class="field__hint">Shown on cards and lists.</span>
          @if (invalid('summary')) { <span class="field__error" role="alert">Enter a summary of at least 10 characters.</span> }
        </div>

        <div class="field" [class.field--invalid]="invalid('body')">
          <label class="field__label" for="body">Full notice <span class="req">*</span></label>
          <textarea id="body" class="textarea tall" formControlName="body" maxlength="3000"></textarea>
          @if (invalid('body')) { <span class="field__error" role="alert">Enter the full notice (at least 15 characters).</span> }
        </div>

        <div class="form-row form-row--2">
          <div class="field">
            <label class="field__label" for="expiresAt">Expiry date <span class="muted small">(optional)</span></label>
            <input id="expiresAt" class="input" type="date" formControlName="expiresAt" />
            <span class="field__hint">The notice disappears from the public site after this date.</span>
          </div>
          <div class="field">
            <label class="field__label" for="imageUrl">Image</label>
            <select id="imageUrl" class="select" formControlName="imageUrl">
              <option value="">No image</option>
              @for (i of images; track i.url) { <option [value]="i.url">{{ i.label }}</option> }
            </select>
          </div>
        </div>

        @if (!isEdit()) {
          <div class="field">
            <label class="check"><input type="checkbox" formControlName="publishNow" /> <span>Publish immediately</span></label>
          </div>
        }

        <div class="row">
          <button type="submit" class="btn btn--primary">{{ isEdit() ? 'Save changes' : 'Create announcement' }}</button>
          <a routerLink="/admin/announcements" class="btn btn--ghost">Cancel</a>
        </div>
      </form>
    }
  `,
  styles: `
    .back {
      display: inline-flex;
      align-items: center;
      gap: 0.4rem;
      font-weight: 600;
      text-decoration: none;
      margin-bottom: 0.75rem;
    }
    .narrow {
      max-width: 48rem;
    }
    .tall {
      min-height: 10rem;
    }
  `
})
export class AnnouncementFormPage {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly announcements = inject(AnnouncementService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);

  readonly id = input<string>();

  protected readonly categories = ANNOUNCEMENT_CATEGORIES;
  protected readonly priorities = ANNOUNCEMENT_PRIORITIES;
  protected readonly images = [
    { label: 'Community meeting', url: IMAGES.announcements.meeting },
    { label: 'Community event', url: IMAGES.announcements.event },
    { label: 'Road works', url: IMAGES.development.road },
    { label: 'Water infrastructure', url: IMAGES.development.water }
  ];

  protected readonly announcement = computed(() => {
    const id = this.id();
    return id ? this.announcements.getById(id) : undefined;
  });
  protected readonly isEdit = computed(() => !!this.id());

  protected readonly form = this.fb.group({
    title: ['', [Validators.required, Validators.minLength(5), Validators.maxLength(120)]],
    category: this.fb.control<AnnouncementCategory>('general'),
    priority: this.fb.control<AnnouncementPriority>('normal'),
    summary: ['', [Validators.required, Validators.minLength(10), Validators.maxLength(200)]],
    body: ['', [Validators.required, Validators.minLength(15), Validators.maxLength(3000)]],
    expiresAt: [''],
    imageUrl: [''],
    publishNow: [true]
  });

  constructor() {
    effect(() => {
      const id = this.id();
      untracked(() => {
        const a = id ? this.announcements.getById(id) : undefined;
        if (!a) return;
        this.form.reset({
          title: a.title,
          category: a.category,
          priority: a.priority,
          summary: a.summary,
          body: a.body,
          expiresAt: a.expiresAt ?? '',
          imageUrl: a.imageUrl ?? '',
          publishNow: a.published
        });
      });
    });
  }

  protected invalid(name: string): boolean {
    const c = this.form.get(name);
    return !!c && c.invalid && c.touched;
  }

  protected save(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid) return;
    const { publishNow, expiresAt, imageUrl, ...rest } = this.form.getRawValue();
    const input = { ...rest, expiresAt: expiresAt || undefined, imageUrl: imageUrl || undefined };

    const id = this.id();
    if (id) {
      this.announcements.update(id, input);
      this.toast.success('Announcement saved.');
    } else {
      this.announcements.create(input, publishNow).subscribe(() => {
        this.toast.success(publishNow ? 'Announcement published.' : 'Draft saved.');
        void this.router.navigate(['/admin/announcements']);
      });
    }
  }

  protected togglePublished(): void {
    const a = this.announcement();
    if (!a) return;
    this.announcements.setPublished(a.id, !a.published);
    this.toast.success(a.published ? 'Announcement unpublished.' : 'Announcement published.');
  }
}
