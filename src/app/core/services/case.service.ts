import { Signal } from '@angular/core';
import { Observable } from 'rxjs';
import { AssigneeOption, Case, CasePriority, CaseReceipt, CaseStatus, NewCaseRequest, PublicCaseStats, PublicCaseView } from '../models';

export const PRE_REFERENCE_STATUSES: CaseStatus[] = ['received', 'awaiting-review', 'acknowledged', 'referred'];
export const MUNICIPAL_REFERENCE_PATTERN = /^[A-Za-z0-9][A-Za-z0-9 ._/-]{1,39}$/;

/** Rules shared by both implementations (the API enforces the same rules again on the server). */
export function validateStatusChange(current: Case | undefined, status: CaseStatus): string | null {
  if (!current) {
    return 'Case not found.';
  }
  if (status === 'municipal-ref-recorded' && !current.municipalReference) {
    return 'Record the municipal reference number first. A municipal reference must never be claimed without one.';
  }
  return null;
}

/**
 * Case management contract used by components. Two interchangeable implementations exist:
 * DemoCaseService (browser storage) and ApiCaseService (ASP.NET Core API). The one in use is chosen
 * by provideDataServices() from the build's data mode, so components never change.
 *
 * Mutations are fire-and-forget for components: they return immediately (with a validation message
 * where relevant) and the signals update when the change is stored. In API mode, server errors are shown
 * as a toast and the case is reloaded.
 */
export abstract class CaseService {
  /** Cases visible to the signed-in staff member (API) or all demo cases. */
  abstract readonly all: Signal<Case[]>;
  abstract readonly newestFirst: Signal<Case[]>;
  abstract readonly assignees: Signal<AssigneeOption[]>;
  abstract readonly publicStats: Signal<PublicCaseStats>;
  /** API mode asks residents for the phone number they used, so a reference alone reveals nothing. */
  abstract readonly trackingNeedsPhone: boolean;

  /** Refreshes the staff case list. */
  abstract load(): Observable<unknown>;
  /** Loads full details (notes, updates, activity) for one case. */
  abstract loadOne(id: string): Observable<unknown>;

  abstract getById(id: string): Case | undefined;
  /** Details of a request submitted from this browser, for the confirmation page. */
  abstract receipt(reference: string): CaseReceipt | undefined;

  /** Creates a SaronConnect case for councillor assistance. Never creates a municipal ticket. */
  abstract submit(request: NewCaseRequest): Observable<CaseReceipt>;
  /** Public lookup. Only ever returns the resident-safe view. */
  abstract track(reference: string, phone?: string): Observable<PublicCaseView | null>;

  /** Returns an error message, or null when the change was accepted. */
  abstract changeStatus(id: string, status: CaseStatus, message?: string): string | null;
  abstract reopen(id: string, message?: string): void;
  /** Returns an error message, or null when the reference was accepted. */
  abstract recordMunicipalReference(id: string, reference: string): string | null;
  abstract addNote(id: string, text: string): void;
  abstract addUpdate(id: string, message: string): void;
  abstract setFollowUp(id: string, date: string | undefined): void;
  abstract setPriority(id: string, priority: CasePriority): void;
  /** @param assignee an option value from {@link assignees}. */
  abstract assign(id: string, assignee: string): void;
  abstract delete(id: string): void;

  resolve(id: string, message?: string): string | null {
    return this.changeStatus(id, 'resolved', message);
  }
}
