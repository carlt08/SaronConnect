import { Signal, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { CASE_CATEGORIES, CASE_STATUSES } from '../config/labels.config';
import { Case, DashboardSummary, ReportsSummary } from '../models';
import { buildCsv, downloadTextFile } from '../../shared/utilities/csv';
import { todayDateOnly } from '../../shared/utilities/dates';
import { CaseService } from './case.service';

/**
 * Dashboard and report figures. DemoDashboardService calculates them in the browser;
 * ApiDashboardService loads them from the API, which calculates them from the database.
 */
export abstract class DashboardService {
  protected readonly cases = inject(CaseService);

  abstract readonly summary: Signal<DashboardSummary>;
  abstract readonly reports: Signal<ReportsSummary>;

  abstract load(): Observable<unknown>;

  /** Exports case data without resident contact details (data minimisation). */
  exportCasesCsv(cases: Case[] = this.cases.newestFirst()): void {
    const headers = ['Reference', 'Category', 'Title', 'Status', 'Priority', 'Location', 'Submitted', 'Last updated', 'Municipal reference', 'Assigned to', 'Follow-up date'];
    const label = (list: { value: string; label: string }[], v: string) => list.find((o) => o.value === v)?.label ?? v;
    const rows = cases.map((c) => [
      c.reference,
      label(CASE_CATEGORIES, c.category),
      c.title,
      label(CASE_STATUSES, c.status),
      c.priority,
      c.location,
      c.submittedAt.slice(0, 10),
      c.updatedAt.slice(0, 10),
      c.municipalReference ?? '',
      c.assignedTo,
      c.followUpDate ?? ''
    ]);
    downloadTextFile(`saronconnect-cases-${todayDateOnly()}.csv`, buildCsv(headers, rows));
  }
}
