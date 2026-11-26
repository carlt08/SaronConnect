import { DatePipe } from '@angular/common';
import { Component, computed, inject } from '@angular/core';
import { saronConfig } from '../../../core/config/saron.config';
import { AuthService } from '../../../core/services/auth.service';
import { RouterLink } from '@angular/router';
import { DashboardService } from '../../../core/services/dashboard.service';
import { SettingsService } from '../../../core/services/settings.service';
import { BadgeComponent } from '../../../shared/components/badge/badge.component';
import { BarChartComponent } from '../../../shared/components/charts/bar-chart.component';
import { DonutChartComponent } from '../../../shared/components/charts/donut-chart.component';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state.component';
import { IconComponent } from '../../../shared/components/icon/icon.component';
import { RelativeTimePipe } from '../../../shared/pipes/relative-time.pipe';

@Component({
  selector: 'app-dashboard-page',
  imports: [RouterLink, DatePipe, BadgeComponent, BarChartComponent, DonutChartComponent, EmptyStateComponent, IconComponent, RelativeTimePipe],
  templateUrl: './dashboard.page.html',
  styleUrl: './dashboard.page.scss'
})
export class DashboardPage {
  private readonly dashboard = inject(DashboardService);
  protected readonly councillor = inject(SettingsService).councillor;
  private readonly user = inject(AuthService).user;
  protected readonly welcomeName = computed(() => this.user()?.fullName ?? this.councillor().fullName);
  protected readonly demoMode = saronConfig.demoMode;
  protected readonly s = this.dashboard.summary;

  protected readonly kpis = computed(() => {
    const s = this.s();
    return [
      { label: 'Total cases', value: s.totalCases, icon: 'clipboard', tone: '', link: '/admin/cases', query: {} },
      { label: 'New cases', value: s.newCases, icon: 'bell', tone: 'info', link: '/admin/cases', query: { status: '__new' } },
      { label: 'Open cases', value: s.openCases, icon: 'folder', tone: 'warning', link: '/admin/cases', query: { status: '__open' } },
      { label: 'Overdue follow-ups', value: s.overdueFollowUps, icon: 'clock', tone: 'danger', link: '/admin/cases', query: { status: '__overdue' } },
      { label: 'Resolved cases', value: s.resolvedCases, icon: 'check-circle', tone: '', link: '/admin/cases', query: { status: '__closed' } },
      { label: 'Active projects', value: s.activeProjects, icon: 'tool', tone: 'info', link: '/admin/projects', query: {} }
    ];
  });

  protected readonly statusChart = computed(() => this.s().byStatus.map((i) => ({ label: i.label, value: i.count })));
  protected readonly categoryChart = computed(() => this.s().byCategory.map((i) => ({ label: i.label, value: i.count })));
}
