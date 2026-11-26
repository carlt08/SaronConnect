import { DatePipe } from '@angular/common';
import { Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { CASE_CATEGORIES, CASE_PRIORITIES, CASE_STATUSES, CONTACT_METHODS, labelOf } from '../../../core/config/labels.config';
import { saronConfig } from '../../../core/config/saron.config';
import { CasePriority, CaseStatus } from '../../../core/models';
import { CaseService } from '../../../core/services/case.service';
import { AuthService } from '../../../core/services/auth.service';
import { ConfirmService } from '../../../core/services/confirm.service';
import { ToastService } from '../../../core/services/toast.service';
import { BadgeComponent } from '../../../shared/components/badge/badge.component';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state.component';
import { IconComponent } from '../../../shared/components/icon/icon.component';
import { SafeImageComponent } from '../../../shared/components/safe-image/safe-image.component';
import { isClosedStatus, isOverdueFollowUp } from '../../../shared/utilities/case-helpers';
import { FileSizePipe } from '../../../shared/pipes/file-size.pipe';

@Component({
  selector: 'app-case-detail-page',
  imports: [ReactiveFormsModule, RouterLink, DatePipe, BadgeComponent, EmptyStateComponent, IconComponent, SafeImageComponent, FileSizePipe],
  templateUrl: './case-detail.page.html',
  styleUrl: './case-detail.page.scss'
})
export class CaseDetailPage {
  private readonly cases = inject(CaseService);
  private readonly auth = inject(AuthService);
  private readonly confirm = inject(ConfirmService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);

  readonly id = input.required<string>();

  protected readonly statuses = CASE_STATUSES;
  protected readonly priorities = CASE_PRIORITIES;
  protected readonly assignees = this.cases.assignees;
  /** The API only lets administrators delete cases. */
  protected readonly canDelete = computed(() => saronConfig.demoMode || this.auth.user()?.role === 'Administrator');

  protected readonly case = computed(() => this.cases.getById(this.id()));
  protected readonly categoryLabel = computed(() => labelOf(CASE_CATEGORIES, this.case()?.category));
  protected readonly contactLabel = computed(() => labelOf(CONTACT_METHODS, this.case()?.resident.preferredContact));
  protected readonly isClosed = computed(() => { const c = this.case(); return !!c && isClosedStatus(c.status); });
  protected readonly isOverdue = computed(() => { const c = this.case(); return !!c && isOverdueFollowUp(c); });
  protected readonly updatesNewestFirst = computed(() => [...(this.case()?.updates ?? [])].reverse());
  protected readonly notesNewestFirst = computed(() => [...(this.case()?.notes ?? [])].reverse());
  protected readonly activityNewestFirst = computed(() => [...(this.case()?.activity ?? [])].reverse());

  /** Free WhatsApp click-to-chat link (wa.me): opens WhatsApp with a message the staff member sends themselves. */
  protected readonly whatsAppLink = computed(() => {
    const c = this.case();
    const digits = c?.resident.phone.replace(/\D/g, '') ?? '';
    const international = digits.length === 10 && digits.startsWith('0') ? `27${digits.slice(1)}` : digits;
    if (!c || international.length < 9) return null;
    const latest = c.updates.at(-1)?.message;
    const text = `Hello ${c.resident.fullName}, this is the ward councillor's office about your SaronConnect request ${c.reference}.` +
      (latest ? ` Latest update: ${latest}` : '');
    return `https://wa.me/${international}?text=${encodeURIComponent(text)}`;
  });

  private readonly currentStatus = computed(() => this.case()?.status);
  private readonly currentFollowUp = computed(() => this.case()?.followUpDate ?? '');

  protected readonly statusCtl = new FormControl<CaseStatus>('received', { nonNullable: true });
  protected readonly statusMessageCtl = new FormControl('', { nonNullable: true, validators: Validators.maxLength(500) });
  protected readonly referenceCtl = new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.maxLength(40)] });
  protected readonly followUpCtl = new FormControl('', { nonNullable: true });
  protected readonly updateCtl = new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.minLength(5), Validators.maxLength(500)] });
  protected readonly noteCtl = new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.maxLength(1000)] });

  protected readonly referenceError = signal('');

  constructor() {
    effect(() => {
      const status = this.currentStatus();
      untracked(() => status && this.statusCtl.setValue(status));
    });
    effect(() => {
      const follow = this.currentFollowUp();
      untracked(() => this.followUpCtl.setValue(follow));
    });
  }

  protected changeStatus(): void {
    const c = this.case();
    if (!c) return;
    if (this.statusCtl.value === c.status && !this.statusMessageCtl.value.trim()) {
      this.toast.info('Choose a different status first.');
      return;
    }
    const error = this.cases.changeStatus(c.id, this.statusCtl.value, this.statusMessageCtl.value);
    if (error) {
      this.toast.error(error);
      return;
    }
    this.statusMessageCtl.reset();
    this.toast.success('Status updated. The resident can see this on the tracking page.');
  }

  protected resolve(): void {
    const c = this.case();
    if (!c) return;
    const error = this.cases.resolve(c.id, this.statusMessageCtl.value);
    if (error) {
      this.toast.error(error);
      return;
    }
    this.statusMessageCtl.reset();
    this.toast.success('Case marked as resolved.');
  }

  protected async reopen(): Promise<void> {
    const c = this.case();
    if (!c) return;
    const ok = await this.confirm.ask({
      title: 'Reopen this case?',
      message: 'The case will return to "Awaiting Review" and the resident will see that it has been reopened.',
      confirmLabel: 'Reopen case'
    });
    if (ok) {
      this.cases.reopen(c.id);
      this.toast.success('Case reopened.');
    }
  }

  protected async remove(): Promise<void> {
    const c = this.case();
    if (!c) return;
    const ok = await this.confirm.ask({
      title: 'Delete this case?',
      message: `${c.reference} will be permanently removed, including its notes and updates. This cannot be undone.`,
      confirmLabel: 'Delete case',
      danger: true
    });
    if (ok) {
      this.cases.delete(c.id);
      this.toast.success('Case deleted.');
      void this.router.navigate(['/admin/cases']);
    }
  }

  protected recordReference(): void {
    const c = this.case();
    if (!c) return;
    this.referenceCtl.markAsTouched();
    if (this.referenceCtl.invalid) {
      this.referenceError.set('Enter the municipal reference number.');
      return;
    }
    const error = this.cases.recordMunicipalReference(c.id, this.referenceCtl.value);
    this.referenceError.set(error ?? '');
    if (!error) {
      this.referenceCtl.reset();
      this.toast.success('Municipal reference recorded and shared on the tracking page.');
    }
  }

  protected saveFollowUp(): void {
    const c = this.case();
    if (!c) return;
    this.cases.setFollowUp(c.id, this.followUpCtl.value || undefined);
    this.toast.success(this.followUpCtl.value ? 'Follow-up date saved.' : 'Follow-up date cleared.');
  }

  protected clearFollowUp(): void {
    this.followUpCtl.setValue('');
    this.saveFollowUp();
  }

  protected publishUpdate(): void {
    const c = this.case();
    if (!c) return;
    this.updateCtl.markAsTouched();
    if (this.updateCtl.invalid) return;
    this.cases.addUpdate(c.id, this.updateCtl.value);
    this.updateCtl.reset();
    this.toast.success('Update published to the tracking page.');
  }

  protected saveNote(): void {
    const c = this.case();
    if (!c) return;
    this.noteCtl.markAsTouched();
    if (this.noteCtl.invalid) return;
    this.cases.addNote(c.id, this.noteCtl.value);
    this.noteCtl.reset();
    this.toast.success('Internal note saved.');
  }

  protected setPriority(event: Event): void {
    const c = this.case();
    if (c) this.cases.setPriority(c.id, (event.target as HTMLSelectElement).value as CasePriority);
  }

  protected assign(event: Event): void {
    const c = this.case();
    if (c) this.cases.assign(c.id, (event.target as HTMLSelectElement).value);
  }
}
