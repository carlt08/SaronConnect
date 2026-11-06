import { DatePipe } from '@angular/common';
import { Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { CASE_CATEGORIES, CASE_PRIORITIES, CASE_STATUSES } from '../../../core/config/labels.config';
import { Case } from '../../../core/models';
import { CaseService } from '../../../core/services/case.service';
import { DashboardService } from '../../../core/services/dashboard.service';
import { ToastService } from '../../../core/services/toast.service';
import { BadgeComponent } from '../../../shared/components/badge/badge.component';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state.component';
import { IconComponent } from '../../../shared/components/icon/icon.component';
import { PaginationComponent } from '../../../shared/components/pagination/pagination.component';
import { isClosedStatus, isNewCase, isOpenCase, isOverdueFollowUp } from '../../../shared/utilities/case-helpers';

interface Filters {
  q: string;
  category: string;
  status: string;
  priority: string;
  range: string;
  sort: string;
}

const EMPTY_FILTERS: Filters = { q: '', category: '', status: '', priority: '', range: 'all', sort: 'newest' };
const PRIORITY_RANK: Record<string, number> = { urgent: 0, high: 1, medium: 2, low: 3 };
const DAY_MS = 24 * 60 * 60 * 1000;

@Component({
  selector: 'app-cases-list-page',
  imports: [RouterLink, DatePipe, BadgeComponent, EmptyStateComponent, IconComponent, PaginationComponent],
  templateUrl: './cases-list.page.html',
  styleUrl: './cases-list.page.scss'
})
export class CasesListPage {
  private readonly cases = inject(CaseService);
  private readonly dashboard = inject(DashboardService);
  private readonly toast = inject(ToastService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  protected readonly categories = CASE_CATEGORIES;
  protected readonly statuses = CASE_STATUSES;
  protected readonly priorities = CASE_PRIORITIES;
  protected readonly pageSize = 10;

  protected readonly filters = signal<Filters>({ ...EMPTY_FILTERS });
  protected readonly page = signal(1);

  private readonly queryParams = toSignal(this.route.queryParamMap, { initialValue: this.route.snapshot.queryParamMap });

  protected readonly filtered = computed(() => {
    const f = this.filters();
    const q = f.q.trim().toLowerCase();
    const since = f.range === 'all' ? 0 : Date.now() - Number(f.range) * DAY_MS;

    const list = this.cases.all().filter((c) => {
      if (q) {
        const haystack = `${c.reference} ${c.title} ${c.location} ${c.resident.fullName} ${c.municipalReference ?? ''}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      if (f.category && c.category !== f.category) return false;
      if (f.priority && c.priority !== f.priority) return false;
      if (since && new Date(c.submittedAt).getTime() < since) return false;
      return this.matchesStatus(c, f.status);
    });

    return list.sort((a, b) => this.compare(a, b, f.sort));
  });

  protected readonly paged = computed(() => {
    const start = (this.page() - 1) * this.pageSize;
    return this.filtered().slice(start, start + this.pageSize);
  });

  protected readonly hasFilters = computed(() => JSON.stringify(this.filters()) !== JSON.stringify(EMPTY_FILTERS));

  constructor() {
    effect(() => {
      const params = this.queryParams();
      untracked(() => {
        this.filters.set({
          ...EMPTY_FILTERS,
          q: params.get('q') ?? '',
          status: params.get('status') ?? '',
          category: params.get('category') ?? ''
        });
        this.page.set(1);
      });
    });
  }

  protected patch(change: Partial<Filters>): void {
    this.filters.update((f) => ({ ...f, ...change }));
    this.page.set(1);
  }

  protected clear(): void {
    this.filters.set({ ...EMPTY_FILTERS });
    this.page.set(1);
    void this.router.navigate([], { queryParams: {} });
  }

  protected val(event: Event): string {
    return (event.target as HTMLInputElement | HTMLSelectElement).value;
  }

  protected overdue(c: Case): boolean {
    return isOverdueFollowUp(c);
  }

  protected exportFiltered(): void {
    this.dashboard.exportCasesCsv(this.filtered());
    this.toast.success(`Exported ${this.filtered().length} cases to CSV.`);
  }

  private matchesStatus(c: Case, status: string): boolean {
    switch (status) {
      case '':
        return true;
      case '__open':
        return isOpenCase(c);
      case '__new':
        return isNewCase(c);
      case '__overdue':
        return isOverdueFollowUp(c);
      case '__closed':
        return isClosedStatus(c.status);
      default:
        return c.status === status;
    }
  }

  private compare(a: Case, b: Case, sort: string): number {
    switch (sort) {
      case 'oldest':
        return a.submittedAt.localeCompare(b.submittedAt);
      case 'updated':
        return b.updatedAt.localeCompare(a.updatedAt);
      case 'priority':
        return PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority] || b.submittedAt.localeCompare(a.submittedAt);
      case 'status':
        return a.status.localeCompare(b.status) || b.submittedAt.localeCompare(a.submittedAt);
      default:
        return b.submittedAt.localeCompare(a.submittedAt);
    }
  }
}
