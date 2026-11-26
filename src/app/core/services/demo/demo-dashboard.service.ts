import { Injectable, computed, inject } from '@angular/core';
import { Observable, of } from 'rxjs';
import { CASE_CATEGORIES, CASE_STATUSES } from '../../config/labels.config';
import { ActivityFeedItem, Case, CountItem, DashboardSummary, FollowUpItem, MonthlyTrendPoint, ReportsSummary } from '../../models';
import { isClosedStatus, isNewCase, isOpenCase, isOverdueFollowUp } from '../../../shared/utilities/case-helpers';
import { todayDateOnly } from '../../../shared/utilities/dates';
import { AnnouncementService } from '../announcement.service';
import { DashboardService } from '../dashboard.service';
import { ProjectService } from '../project.service';

@Injectable()
export class DemoDashboardService extends DashboardService {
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

  load(): Observable<unknown> {
    return of(true);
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
