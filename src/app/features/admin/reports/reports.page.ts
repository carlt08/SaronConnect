import { Component, computed, inject } from '@angular/core';
import { saronConfig } from '../../../core/config/saron.config';
import { RouterLink } from '@angular/router';
import { DashboardService } from '../../../core/services/dashboard.service';
import { ToastService } from '../../../core/services/toast.service';
import { BarChartComponent } from '../../../shared/components/charts/bar-chart.component';
import { DonutChartComponent } from '../../../shared/components/charts/donut-chart.component';
import { TrendChartComponent } from '../../../shared/components/charts/trend-chart.component';
import { IconComponent } from '../../../shared/components/icon/icon.component';

@Component({
  selector: 'app-reports-page',
  imports: [RouterLink, BarChartComponent, DonutChartComponent, TrendChartComponent, IconComponent],
  template: `
    <div class="page-head">
      <div>
        <h1>Reports</h1>
        <p class="muted">An overview of cases handled through SaronConnect{{ demoMode ? ' (demonstration data)' : '' }}.</p>
      </div>
      <button type="button" class="btn btn--primary" (click)="export()"><app-icon name="download" /> Export cases to CSV</button>
    </div>

    <div class="kpis">
      <div class="card kpi"><span class="kpi__icon"><app-icon name="clipboard" size="1.5rem" /></span><span><span class="kpi__value">{{ r().totalReceived }}</span><span class="kpi__label">Total cases received</span></span></div>
      <div class="card kpi"><span class="kpi__icon"><app-icon name="check-circle" size="1.5rem" /></span><span><span class="kpi__value">{{ r().resolved }}</span><span class="kpi__label">Resolved cases</span></span></div>
      <div class="card kpi"><span class="kpi__icon kpi__icon--warning"><app-icon name="folder" size="1.5rem" /></span><span><span class="kpi__value">{{ r().outstanding }}</span><span class="kpi__label">Outstanding cases</span></span></div>
      <a routerLink="/admin/cases" [queryParams]="{ status: '__overdue' }" class="card card--interactive kpi"><span class="kpi__icon kpi__icon--danger"><app-icon name="clock" size="1.5rem" /></span><span><span class="kpi__value">{{ r().overdueFollowUps }}</span><span class="kpi__label">Overdue follow-ups</span></span></a>
    </div>

    <div class="grid-main">
      <section class="card card--pad span-2">
        <h2 class="card__title"><app-icon name="trending-up" /> Monthly case trends (last 6 months)</h2>
        <app-trend-chart [data]="r().monthlyTrend" />
      </section>

      <section class="card card--pad">
        <h2 class="card__title">Cases by category</h2>
        <app-bar-chart [data]="categoryData()" />
      </section>

      <section class="card card--pad">
        <h2 class="card__title">Cases by status</h2>
        <app-donut-chart [data]="statusData()" centerLabel="cases" ariaLabel="Cases by status" />
      </section>
    </div>
  `,
  styles: `
    .kpis {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 0.75rem;
      margin-bottom: 1rem;
    }
    .grid-main {
      display: grid;
      gap: 1rem;
    }
    @media (min-width: 1000px) {
      .kpis {
        grid-template-columns: repeat(4, 1fr);
      }
      .grid-main {
        grid-template-columns: 1fr 1fr;
      }
      .span-2 {
        grid-column: 1 / -1;
      }
    }
  `
})
export class ReportsPage {
  private readonly dashboard = inject(DashboardService);
  private readonly toast = inject(ToastService);
  protected readonly demoMode = saronConfig.demoMode;

  protected readonly r = this.dashboard.reports;
  protected readonly categoryData = computed(() => this.r().byCategory.map((i) => ({ label: i.label, value: i.count })));
  protected readonly statusData = computed(() => this.r().byStatus.map((i) => ({ label: i.label, value: i.count })));

  protected export(): void {
    this.dashboard.exportCasesCsv();
    this.toast.success('CSV exported. Resident contact details are not included.');
  }
}
