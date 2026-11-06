import { Injectable, computed, inject } from '@angular/core';
import { Observable, defer, delay, of, throwError } from 'rxjs';
import { CASE_STATUSES, labelOf } from '../config/labels.config';
import { saronConfig } from '../config/saron.config';
import { Case, CaseActivity, CasePriority, CaseStatus, CaseUpdate, NewCaseRequest, PublicCaseView } from '../models';
import { assistanceStatusLabel } from '../../shared/utilities/case-helpers';
import { newId } from '../../shared/utilities/ids';
import { DemoDataService } from './demo-data.service';
import { NotificationService } from './notification.service';
import { SettingsService } from './settings.service';
import { SYSTEM_AUTHOR } from '../data/demo-seed';

const PRE_REFERENCE_STATUSES: CaseStatus[] = ['received', 'awaiting-review', 'acknowledged', 'referred'];
const MUNICIPAL_REFERENCE_PATTERN = /^[A-Za-z0-9][A-Za-z0-9 ._/-]{1,39}$/;

/**
 * Case management. A future HttpClient implementation should expose the same methods
 * (see docs/api-integration-plan.md for the endpoint mapping).
 */
@Injectable({ providedIn: 'root' })
export class CaseService {
  private readonly data = inject(DemoDataService);
  private readonly notifications = inject(NotificationService);
  private readonly settings = inject(SettingsService);

  readonly all = this.data.cases.value;
  readonly newestFirst = computed(() => [...this.all()].sort((a, b) => b.submittedAt.localeCompare(a.submittedAt)));

  getById(id: string): Case | undefined {
    return this.all().find((c) => c.id === id);
  }

  getByReference(reference: string): Case | undefined {
    const wanted = reference.trim().toUpperCase();
    return this.all().find((c) => c.reference.toUpperCase() === wanted);
  }

  /** Creates a SaronConnect case for councillor assistance. Does NOT create any municipal ticket. */
  submit(request: NewCaseRequest): Observable<Case> {
    if (!this.settings.assistanceEnabled()) {
      return throwError(() => new Error('Councillor assistance is currently unavailable.'));
    }
    return defer(() => of(this.create(request))).pipe(delay(800));
  }

  /** Public lookup. Only ever returns the resident-safe view. */
  track(reference: string): Observable<PublicCaseView | null> {
    return defer(() => {
      const found = this.getByReference(reference);
      return of(found ? this.toPublicView(found) : null);
    }).pipe(delay(500));
  }

  toPublicView(c: Case): PublicCaseView {
    return {
      reference: c.reference,
      category: c.category,
      title: c.title,
      description: c.description,
      location: c.location,
      submittedAt: c.submittedAt,
      updatedAt: c.updatedAt,
      status: c.status,
      assistanceStatus: assistanceStatusLabel(c.status),
      municipalReference: c.municipalReference,
      updates: c.updates.map(({ id, message, status, author, createdAt }) => ({ id, message, status, author, createdAt }))
    };
  }

  /** Returns an error message, or null on success. */
  changeStatus(id: string, status: CaseStatus, message?: string): string | null {
    const current = this.getById(id);
    if (!current) {
      return 'Case not found.';
    }
    if (current.status === status) {
      return null;
    }
    if (status === 'municipal-ref-recorded' && !current.municipalReference) {
      return 'Record the municipal reference number first. A municipal reference must never be claimed without one.';
    }
    this.mutate(id, (c) => {
      const now = new Date().toISOString();
      const base = this.touch(c, now, 'status', `Status changed to ${labelOf(CASE_STATUSES, status)}`);
      const update = this.makeUpdate(now, message?.trim() || this.defaultMessage(status, c), status);
      return {
        ...base,
        status,
        resolvedAt: status === 'resolved' ? now : status === 'closed' ? (c.resolvedAt ?? now) : undefined,
        updates: [...c.updates, update]
      };
    });
    return null;
  }

  resolve(id: string, message?: string): string | null {
    return this.changeStatus(id, 'resolved', message);
  }

  reopen(id: string, message?: string): void {
    this.mutate(id, (c) => {
      const now = new Date().toISOString();
      const base = this.touch(c, now, 'status', 'Case reopened for further review');
      const update = this.makeUpdate(now, message?.trim() || 'This case has been reopened for further review.', 'awaiting-review');
      return { ...base, status: 'awaiting-review', resolvedAt: undefined, updates: [...c.updates, update] };
    });
  }

  /** Returns an error message, or null on success. */
  recordMunicipalReference(id: string, reference: string): string | null {
    const value = reference.trim();
    if (!MUNICIPAL_REFERENCE_PATTERN.test(value)) {
      return 'Enter the reference exactly as shown by the municipality (letters, numbers, spaces, - . _ /).';
    }
    this.mutate(id, (c) => {
      const now = new Date().toISOString();
      const base = this.touch(c, now, 'reference', `Municipal reference recorded: ${value}`);
      const advance = PRE_REFERENCE_STATUSES.includes(c.status);
      const update = this.makeUpdate(
        now,
        `A municipal reference number has been recorded: ${value}.`,
        advance ? 'municipal-ref-recorded' : c.status
      );
      return {
        ...base,
        municipalReference: value,
        status: advance ? 'municipal-ref-recorded' : c.status,
        updates: [...c.updates, update]
      };
    });
    return null;
  }

  addNote(id: string, text: string): void {
    this.mutate(id, (c) => {
      const now = new Date().toISOString();
      const base = this.touch(c, now, 'note', 'Internal note added');
      return { ...base, notes: [...c.notes, { id: newId('note'), text: text.trim(), author: this.actor(), createdAt: now }] };
    });
  }

  addUpdate(id: string, message: string): void {
    this.mutate(id, (c) => {
      const now = new Date().toISOString();
      const base = this.touch(c, now, 'update', 'Update published to the resident');
      return { ...base, updates: [...c.updates, this.makeUpdate(now, message.trim())] };
    });
  }

  setFollowUp(id: string, date: string | undefined): void {
    this.mutate(id, (c) => {
      const base = this.touch(c, new Date().toISOString(), 'follow-up', date ? `Follow-up date set to ${date}` : 'Follow-up date cleared');
      return { ...base, followUpDate: date || undefined };
    });
  }

  setPriority(id: string, priority: CasePriority): void {
    this.mutate(id, (c) => ({ ...this.touch(c, new Date().toISOString(), 'priority', `Priority set to ${priority}`), priority }));
  }

  assign(id: string, assignedTo: string): void {
    this.mutate(id, (c) => ({ ...this.touch(c, new Date().toISOString(), 'assignment', `Assigned to ${assignedTo}`), assignedTo }));
  }

  delete(id: string): void {
    this.data.cases.update((list) => list.filter((c) => c.id !== id));
  }

  private create(request: NewCaseRequest): Case {
    const number = this.nextNumber();
    const now = new Date().toISOString();
    const reference = `SC-${new Date().getFullYear()}-${number}`;
    const created: CaseActivity = {
      id: newId('act'),
      type: 'created',
      text: 'Request submitted by resident via SaronConnect',
      actor: request.resident.fullName,
      createdAt: now
    };
    const received: CaseUpdate = {
      id: newId('upd'),
      status: 'received',
      author: SYSTEM_AUTHOR,
      createdAt: now,
      message: 'Your request has been received by SaronConnect. This is not an official municipal service ticket.'
    };
    const newCase: Case = {
      id: `case-${number}`,
      reference,
      category: request.category,
      title: request.title.trim(),
      description: request.description.trim(),
      location: request.location.trim(),
      resident: { ...request.resident, email: request.resident.email?.trim() || undefined },
      attachments: request.attachments,
      status: 'received',
      priority: 'medium',
      assignedTo: saronConfig.assignees[0],
      submittedAt: now,
      updatedAt: now,
      consentGivenAt: now,
      notes: [],
      updates: [received],
      activity: [created],
      isDemo: false
    };
    this.data.cases.update((list) => [newCase, ...list]);
    this.notifications.push({
      type: 'new-case',
      title: 'New request received',
      message: `${reference}: ${newCase.title}`,
      link: `/admin/cases/${newCase.id}`
    });
    return newCase;
  }

  private nextNumber(): number {
    const highest = this.all().reduce((max, c) => Math.max(max, Number(c.reference.split('-').pop()) || 0), 1000);
    return highest + 1;
  }

  private mutate(id: string, fn: (c: Case) => Case): void {
    this.data.cases.update((list) => list.map((c) => (c.id === id ? fn(c) : c)));
  }

  private actor(): string {
    return this.settings.councillor().fullName;
  }

  private touch(c: Case, now: string, type: CaseActivity['type'], text: string): Case {
    return { ...c, updatedAt: now, activity: [...c.activity, { id: newId('act'), type, text, actor: this.actor(), createdAt: now }] };
  }

  private makeUpdate(now: string, message: string, status?: CaseStatus): CaseUpdate {
    return { id: newId('upd'), message, status, author: this.actor(), createdAt: now };
  }

  private defaultMessage(status: CaseStatus, c: Case): string {
    if (status === 'municipal-ref-recorded' && c.municipalReference) {
      return `A municipal reference number has been recorded: ${c.municipalReference}.`;
    }
    return CASE_STATUSES.find((s) => s.value === status)?.publicMessage ?? '';
  }
}
