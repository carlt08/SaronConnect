import { Announcement } from './announcement.model';
import { Case, CaseActivity } from './case.model';

export interface CountItem {
  key: string;
  label: string;
  count: number;
}

export interface MonthlyTrendPoint {
  label: string;
  received: number;
  resolved: number;
}

export interface FollowUpItem {
  caseId: string;
  reference: string;
  title: string;
  date: string;
  overdue: boolean;
}

export interface ActivityFeedItem extends CaseActivity {
  caseId: string;
  reference: string;
}

export interface DashboardSummary {
  totalCases: number;
  newCases: number;
  openCases: number;
  overdueFollowUps: number;
  resolvedCases: number;
  activeProjects: number;
  byStatus: CountItem[];
  byCategory: CountItem[];
  recentCases: Case[];
  latestActivity: ActivityFeedItem[];
  upcomingFollowUps: FollowUpItem[];
  recentAnnouncements: Announcement[];
}

export interface ReportsSummary {
  totalReceived: number;
  resolved: number;
  outstanding: number;
  overdueFollowUps: number;
  byCategory: CountItem[];
  byStatus: CountItem[];
  monthlyTrend: MonthlyTrendPoint[];
}
