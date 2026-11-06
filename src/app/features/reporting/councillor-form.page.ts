import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AbstractControl, FormGroup, NonNullableFormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { CASE_CATEGORIES, CONTACT_METHODS, labelOf } from '../../core/config/labels.config';
import { saronConfig } from '../../core/config/saron.config';
import { Attachment, CaseCategory, ContactMethod } from '../../core/models';
import { CaseService } from '../../core/services/case.service';
import { SettingsService } from '../../core/services/settings.service';
import { ToastService } from '../../core/services/toast.service';
import { EmergencyNoticeComponent } from '../../shared/components/emergency-notice/emergency-notice.component';
import { IconComponent } from '../../shared/components/icon/icon.component';
import { PageHeaderComponent } from '../../shared/components/page-header/page-header.component';
import { FileSizePipe } from '../../shared/pipes/file-size.pipe';
import { downscaleImage, validateImageFile } from '../../shared/utilities/image';
import { newId } from '../../shared/utilities/ids';

const STEPS = [
  { key: 'issue', label: 'The issue' },
  { key: 'place', label: 'Location & photos' },
  { key: 'contact', label: 'About you' }
] as const;

const PHONE_PATTERN = /^(\+27|0)[0-9 ()-]{8,14}$/;

@Component({
  selector: 'app-councillor-form-page',
  imports: [ReactiveFormsModule, RouterLink, PageHeaderComponent, IconComponent, EmergencyNoticeComponent, FileSizePipe],
  templateUrl: './councillor-form.page.html',
  styleUrl: './councillor-form.page.scss'
})
export class CouncillorFormPage {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly router = inject(Router);
  private readonly cases = inject(CaseService);
  private readonly settings = inject(SettingsService);
  private readonly toast = inject(ToastService);

  protected readonly steps = STEPS;
  protected readonly categories = CASE_CATEGORIES;
  protected readonly contactMethods = CONTACT_METHODS;
  protected readonly maxFiles = saronConfig.upload.maxFiles;

  protected readonly step = signal(0);
  protected readonly photos = signal<Attachment[]>([]);
  protected readonly photoError = signal('');
  protected readonly processingPhotos = signal(false);
  protected readonly submitting = signal(false);
  protected readonly submitError = signal('');

  protected readonly form = this.fb.group({
    issue: this.fb.group({
      category: this.fb.control<CaseCategory | ''>('', Validators.required),
      title: ['', [Validators.required, Validators.minLength(5), Validators.maxLength(100)]],
      description: ['', [Validators.required, Validators.minLength(15), Validators.maxLength(1000)]]
    }),
    place: this.fb.group({
      location: ['', [Validators.required, Validators.minLength(5), Validators.maxLength(200)]]
    }),
    contact: this.fb.group({
      fullName: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(80)]],
      phone: ['', [Validators.required, Validators.pattern(PHONE_PATTERN)]],
      email: ['', [Validators.email, Validators.maxLength(120)]],
      preferredContact: this.fb.control<ContactMethod>('whatsapp', Validators.required),
      consent: [false, Validators.requiredTrue]
    })
  });

  constructor() {
    const contact = this.form.controls.contact.controls;
    contact.preferredContact.valueChanges.pipe(takeUntilDestroyed(inject(DestroyRef))).subscribe((method) => {
      contact.email.setValidators(method === 'email' ? [Validators.required, Validators.email] : [Validators.email, Validators.maxLength(120)]);
      contact.email.updateValueAndValidity();
    });
  }

  protected get currentGroup(): FormGroup {
    return this.form.get(STEPS[this.step()].key) as FormGroup;
  }

  protected get selectedCategoryLabel(): string {
    return labelOf(CASE_CATEGORIES, this.form.controls.issue.controls.category.value);
  }

  protected next(): void {
    const group = this.currentGroup;
    if (group.invalid) {
      group.markAllAsTouched();
      return;
    }
    this.step.update((s) => Math.min(STEPS.length - 1, s + 1));
    this.scrollTop();
  }

  protected back(): void {
    this.step.update((s) => Math.max(0, s - 1));
    this.scrollTop();
  }

  protected invalid(path: string): boolean {
    const control = this.form.get(path);
    return !!control && control.invalid && control.touched;
  }

  protected errorFor(path: string, patternMessage = 'Please check this value.'): string {
    const errors: ValidationErrors | null = (this.form.get(path) as AbstractControl).errors;
    if (!errors) return '';
    if (errors['required'] || errors['requiredTrue']) return 'This field is required.';
    if (errors['minlength']) return `Please enter at least ${errors['minlength'].requiredLength} characters.`;
    if (errors['maxlength']) return `Please keep this under ${errors['maxlength'].requiredLength} characters.`;
    if (errors['email']) return 'Please enter a valid email address, for example name@example.com.';
    if (errors['pattern']) return patternMessage;
    return 'Please check this value.';
  }

  protected async onFilesSelected(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const files = Array.from(input.files ?? []);
    input.value = '';
    this.photoError.set('');
    if (!files.length) return;

    this.processingPhotos.set(true);
    try {
      for (const file of files) {
        if (this.photos().length >= this.maxFiles) {
          this.photoError.set(`You can add up to ${this.maxFiles} photos.`);
          break;
        }
        const check = validateImageFile(file);
        if (!check.ok) {
          this.photoError.set(check.error);
          continue;
        }
        try {
          const { url, sizeBytes } = await downscaleImage(file);
          this.photos.update((list) => [...list, { id: newId('att'), fileName: file.name, mimeType: 'image/jpeg', sizeBytes, url }]);
        } catch {
          this.photoError.set(`"${file.name}" could not be read. Please try a different photo.`);
        }
      }
    } finally {
      this.processingPhotos.set(false);
    }
  }

  protected removePhoto(id: string): void {
    this.photos.update((list) => list.filter((p) => p.id !== id));
    this.photoError.set('');
  }

  protected submit(): void {
    if (!this.settings.assistanceEnabled()) {
      void this.router.navigate(['/report/unavailable']);
      return;
    }
    this.form.markAllAsTouched();
    const firstInvalid = STEPS.findIndex((s) => this.form.get(s.key)?.invalid);
    if (firstInvalid !== -1) {
      this.step.set(firstInvalid);
      return;
    }

    const { issue, place, contact } = this.form.getRawValue();
    this.submitting.set(true);
    this.submitError.set('');
    this.cases
      .submit({
        category: issue.category as CaseCategory,
        title: issue.title,
        description: issue.description,
        location: place.location,
        attachments: this.photos(),
        resident: {
          fullName: contact.fullName.trim(),
          phone: contact.phone.trim(),
          email: contact.email.trim() || undefined,
          preferredContact: contact.preferredContact
        }
      })
      .subscribe({
        next: (created) => {
          this.submitting.set(false);
          this.toast.success('Your request has been submitted.');
          void this.router.navigate(['/report/confirmation', created.reference]);
        },
        error: (err: unknown) => {
          this.submitting.set(false);
          this.submitError.set(err instanceof Error ? err.message : 'Something went wrong. Please try again.');
        }
      });
  }

  private scrollTop(): void {
    document.getElementById('main')?.scrollIntoView({ behavior: 'smooth' });
  }
}
