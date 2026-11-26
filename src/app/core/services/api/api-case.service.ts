import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { EMPTY, Observable, catchError, expand, map, of, reduce, tap, throwError } from 'rxjs';
import { appModeConfig } from '../../config/app-mode.config';
import { AssigneeOption, Case, CasePriority, CaseReceipt, CaseStatus, NewCaseRequest, PublicCaseStats, PublicCaseView } from '../../models';
import { CaseService, MUNICIPAL_REFERENCE_PATTERN, validateStatusChange } from '../case.service';
import { ToastService } from '../toast.service';
import { CaseDto, CaseSummaryDto, PagedResult, PublicCaseDto, apiErrorMessage, mapCase, mapCaseSummary, mapUpdate, toastOnError } from './api-support';

const PAGE_SIZE = 200;

/** API mode: cases are stored by the SaronConnect API. The API enforces every permission and business rule. */
@Injectable()
export class ApiCaseService extends CaseService {
  private readonly http = inject(HttpClient);
  private readonly toast = inject(ToastService);
  private readonly url = `${appModeConfig.apiBaseUrl}/cases`;

  private readonly cases = signal<Case[]>([]);
  private readonly receipts = signal<CaseReceipt[]>([]);
  private readonly staff = signal<AssigneeOption[]>([]);
  private readonly stats = signal<PublicCaseStats>({ received: 0, resolved: 0 });

  readonly trackingNeedsPhone = true;
  readonly all = this.cases.asReadonly();
  readonly newestFirst = computed(() => [...this.all()].sort((a, b) => b.submittedAt.localeCompare(a.submittedAt)));
  readonly assignees = computed<AssigneeOption[]>(() => [{ value: '', label: 'Unassigned' }, ...this.staff()]);
  readonly publicStats = this.stats.asReadonly();

  constructor() {
    super();
    this.refreshStats();
  }

  load(): Observable<unknown> {
    this.http
      .get<{ id: string; fullName: string }[]>(`${this.url}/assignees`)
      .pipe(catchError(() => of([])))
      .subscribe((list) => this.staff.set(list.map((s) => ({ value: s.id, label: s.fullName }))));

    return this.page(1).pipe(
      expand((result) => (result.page * result.pageSize < result.total ? this.page(result.page + 1) : EMPTY)),
      reduce((all, result) => [...all, ...result.items], [] as CaseSummaryDto[]),
      tap((items) => this.cases.set(items.map(mapCaseSummary))),
      toastOnError(this.toast, [] as CaseSummaryDto[])
    );
  }

  loadOne(id: string): Observable<unknown> {
    return this.http.get<CaseDto>(`${this.url}/${id}`).pipe(
      tap((dto) => this.upsert(dto)),
      catchError(() => of(null))
    );
  }

  getById(id: string): Case | undefined {
    return this.all().find((c) => c.id === id);
  }

  receipt(reference: string): CaseReceipt | undefined {
    const wanted = reference.trim().toUpperCase();
    return this.receipts().find((r) => r.reference === wanted);
  }

  submit(request: NewCaseRequest): Observable<CaseReceipt> {
    const body = {
      category: request.category,
      title: request.title,
      description: request.description,
      location: request.location,
      // The report form cannot be submitted without ticking the consent box.
      consentGiven: true,
      resident: request.resident,
      attachments: request.attachments.map((a) => ({ fileName: a.fileName, content: a.url }))
    };
    return this.http.post<CaseReceipt>(this.url, body).pipe(
      tap((receipt) => {
        this.receipts.update((list) => [receipt, ...list]);
        this.refreshStats();
      }),
      catchError((error: unknown) => throwError(() => new Error(apiErrorMessage(error))))
    );
  }

  track(reference: string, phone?: string): Observable<PublicCaseView | null> {
    const url = `${this.url}/track/${encodeURIComponent(reference)}`;
    const request = phone ? this.http.post<PublicCaseDto>(url, { phone }) : this.http.get<PublicCaseDto>(url);
    return request.pipe(
      map((dto): PublicCaseView => ({ ...dto, municipalReference: dto.municipalReference ?? undefined, updates: dto.updates.map(mapUpdate) })),
      catchError((error: unknown) => {
        if (!(error instanceof HttpErrorResponse) || error.status !== 404) {
          this.toast.error(apiErrorMessage(error));
        }
        return of(null);
      })
    );
  }

  changeStatus(id: string, status: CaseStatus, message?: string): string | null {
    const current = this.getById(id);
    const error = validateStatusChange(current, status);
    if (error || (current?.status === status && !message?.trim())) {
      return error;
    }
    this.save(id, this.http.patch<CaseDto>(`${this.url}/${id}/status`, { status, message: message?.trim() || null }));
    return null;
  }

  reopen(id: string, message?: string): void {
    this.save(id, this.http.patch<CaseDto>(`${this.url}/${id}/status`, {
      status: 'awaiting-review',
      message: message?.trim() || 'This case has been reopened for further review.'
    }));
  }

  recordMunicipalReference(id: string, reference: string): string | null {
    const value = reference.trim();
    if (!MUNICIPAL_REFERENCE_PATTERN.test(value)) {
      return 'Enter the reference exactly as shown by the municipality (letters, numbers, spaces, - . _ /).';
    }
    this.save(id, this.http.post<CaseDto>(`${this.url}/${id}/municipal-reference`, { municipalReference: value }));
    return null;
  }

  addNote(id: string, text: string): void {
    this.http.post(`${this.url}/${id}/notes`, { note: text.trim() }).pipe(toastOnError(this.toast)).subscribe(() => this.loadOne(id).subscribe());
  }

  addUpdate(id: string, message: string): void {
    this.http.post(`${this.url}/${id}/updates`, { message: message.trim() }).pipe(toastOnError(this.toast)).subscribe(() => this.loadOne(id).subscribe());
  }

  setFollowUp(id: string, date: string | undefined): void {
    this.updateHandling(id, { followUpDate: date || null });
  }

  setPriority(id: string, priority: CasePriority): void {
    this.updateHandling(id, { priority });
  }

  assign(id: string, assignee: string): void {
    this.updateHandling(id, { assignedToUserId: assignee || null });
  }

  delete(id: string): void {
    this.http
      .delete(`${this.url}/${id}`)
      .pipe(toastOnError(this.toast))
      .subscribe(() => {
        this.cases.update((list) => list.filter((c) => c.id !== id));
        this.refreshStats();
      });
  }

  /** PUT sends the full handling record, so the current values are merged with the change. */
  private updateHandling(id: string, change: { priority?: CasePriority; followUpDate?: string | null; assignedToUserId?: string | null }): void {
    const c = this.getById(id);
    if (!c) return;
    this.save(id, this.http.put<CaseDto>(`${this.url}/${id}`, {
      category: c.category,
      title: c.title,
      description: c.description,
      location: c.location,
      priority: c.priority,
      followUpDate: c.followUpDate ?? null,
      assignedToUserId: c.assignedToId || null,
      ...change
    }));
  }

  /** Applies the server's version of the case; on failure shows the reason and reloads the case. */
  private save(id: string, request: Observable<CaseDto>): void {
    request.subscribe({
      next: (dto) => {
        this.upsert(dto);
        this.refreshStats();
      },
      error: (error: unknown) => {
        this.toast.error(apiErrorMessage(error));
        this.loadOne(id).subscribe();
      }
    });
  }

  private upsert(dto: CaseDto): void {
    const updated = mapCase(dto);
    this.cases.update((list) => (list.some((c) => c.id === updated.id) ? list.map((c) => (c.id === updated.id ? updated : c)) : [updated, ...list]));
  }

  private page(page: number): Observable<PagedResult<CaseSummaryDto>> {
    return this.http.get<PagedResult<CaseSummaryDto>>(this.url, { params: { page, pageSize: PAGE_SIZE } });
  }

  private refreshStats(): void {
    this.http
      .get<{ requestsReceived: number; requestsResolved: number }>(`${this.url}/statistics`)
      .pipe(catchError(() => EMPTY))
      .subscribe((s) => this.stats.set({ received: s.requestsReceived, resolved: s.requestsResolved }));
  }
}
