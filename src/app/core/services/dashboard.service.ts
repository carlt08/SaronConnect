import { Injectable, computed, inject } from '@angular/core';
import { CASE_CATEGORIES, CASE_STATUSES } from '../config/labels.config';
import { ActivityFeedItem, Case, CountItem, DashboardSummary, FollowUpItem, MonthlyTrendPoint, ReportsSummary } from '../models';
import { isClosedStatus, isNewCase, isOpenCase, isOverdueFollowUp } from '../../shared/utilities/case-helpers';
import { buildCsv, downloadTextFile } from '../../shared/utilities/csv';
import { todayDateOnly } from '../../shared/utilities/dates';
import { AnnouncementService } from './announcement.service';
import { CaseService } from './case.service';
import { ProjectService } from './project.service';

@Injectable({ providedIn: 'root' })
export class DashboardService {
  private readonly cases = inject(CaseService);
  private readonly projects = inject(ProjectService);
  private readonly announcements = inject(AnnouncementService);

  readonly summary = computed<DashboardSummary>(() => {
    const all = this.cases.all();
    const today = todayDateOnly();

    const latestActivity: ActivityFeedItem[] = all
      .flatMap((c) => c.activity.map((a) => ({ ...a, caseId: c.id, reference: c.reference })))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, 8);

    const upcomingFollowUps: FollowUpItem[] = all
      .filter((c) => isOpenCase(c) && !!c.followUpDate)
      .map((c) => ({ caseId: c.id, reference: c.reference, title: c.title, date: c.followUpDate as string, overdue: c.followUpDate! < today }))
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(0, 6);

    return {
      totalCases: all.length,
      newCases: all.filter(isNewCase).length,
      openCases: all.filter(isOpenCase).length,
      overdueFollowUps: all.filter((c) => isOverdueFollowUp(c, today)).length,
      resolvedCases: all.filter((c) => isClosedStatus(c.status)).length,
      activeProjects: this.projects.activeCount(),
      byStatus: this.countByStatus(all),
      byCategory: this.countByCategory(all),
      recentCases: this.cases.newestFirst().slice(0, 5),
      latestActivity,
      upcomingFollowUps,
      recentAnnouncements: this.announcements.all().slice(0, 3)
    };
  });

  readonly reports = computed<ReportsSummary>(() => {
    const all = this.cases.all();
    return {
      totalReceived: all.length,
      resolved: all.filter((c) => isClosedStatus(c.status)).length,
      outstanding: all.filter(isOpenCase).length,
      overdueFollowUps: all.filter((c) => isOverdueFollowUp(c)).length,
      byCategory: this.countByCategory(all),
      byStatus: this.countByStatus(all),
      monthlyTrend: this.monthlyTrend(all)
    };
  });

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

  private countByStatus(cases: Case[]): CountItem[] {
    return CASE_STATUSES.map((s) => ({ key: s.value, label: s.label, count: cases.filter((c) => c.status === s.value).length }));
  }

  private countByCategory(cases: Case[]): CountItem[] {
    return CASE_CATEGORIES.map((s) => ({ key: s.value, label: s.label, count: cases.filter((c) => c.category === s.value).length })).filter((i) => i.count > 0);
  }

  private monthlyTrend(cases: Case[], months = 6): MonthlyTrendPoint[] {
    const now = new Date();
    const points: MonthlyTrendPoint[] = [];
    for (let i = months - 1; i >= 0; i--) {
      const start = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${start.getFullYear()}-${String(start.getMonth() + 1).padStart(2, '0')}`;
      points.push({
        label: start.toLocaleDateString('en-ZA', { month: 'short' }),
        received: cases.filter((c) => this.monthKey(c.submittedAt) === key).length,
        resolved: cases.filter((c) => c.resolvedAt && this.monthKey(c.resolvedAt) === key).length
      });
    }
    return points;
  }

  private monthKey(iso: string): string {
    const d = new Date(iso);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  }
}
