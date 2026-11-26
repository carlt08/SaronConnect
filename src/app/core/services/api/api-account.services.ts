import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, catchError, forkJoin, map, of, shareReplay, switchMap, tap } from 'rxjs';
import { appModeConfig } from '../../config/app-mode.config';
import { saronConfig } from '../../config/saron.config';
import { AppSettings, Councillor, DashboardSummary, Notification, NotificationPreferences, ReportsSummary } from '../../models';
import { AuthService, SignedInUser } from '../auth.service';
import { CaseService } from '../case.service';
import { DashboardService } from '../dashboard.service';
import { NotificationService } from '../notification.service';
import { SettingsService } from '../settings.service';
import { ToastService } from '../toast.service';
import { AnnouncementDto, CaseSummaryDto, apiErrorMessage, loadOrToast, mapAnnouncement, mapCaseSummary } from './api-support';

interface SettingsDto {
  municipalReportingUrl: string;
  councillorAssistanceEnabled: boolean;
  councillor: Omit<Councillor, 'id' | 'role' | 'notifications'> & { notifications: NotificationPreferences | null };
}

const DEFAULT_NOTIFICATIONS: NotificationPreferences = { newCase: true, overdueFollowUp: true, weeklySummary: false };

@Injectable()
export class ApiSettingsService extends SettingsService {
  private readonly http = inject(HttpClient);
  private readonly toast = inject(ToastService);
  private readonly url = `${appModeConfig.apiBaseUrl}/settings`;

  private readonly councillorState = signal<Councillor>({
    id: 'councillor',
    fullName: 'Ward Councillor',
    title: 'Ward Councillor',
    role: 'councillor',
    ward: saronConfig.toBeConfirmed,
    email: '',
    phone: saronConfig.toBeConfirmed,
    officeAddress: saronConfig.toBeConfirmed,
    officeHours: saronConfig.toBeConfirmed,
    notifications: DEFAULT_NOTIFICATIONS
  });
  private readonly settingsState = signal<AppSettings>({
    municipalReportingUrl: saronConfig.municipalReportingUrl,
    councillorAssistanceEnabled: saronConfig.councillorAssistanceEnabled
  });

  readonly councillor = this.councillorState.asReadonly();
  readonly settings = this.settingsState.asReadonly();

  load(): Observable<unknown> {
    return this.http.get<SettingsDto>(this.url).pipe(tap((dto) => this.apply(dto)), loadOrToast(this.toast));
  }

  saveCouncillor(c: Councillor): void {
    this.councillorState.set(c);
    const { fullName, title, ward, email, phone, officeAddress, officeHours, notifications } = c;
    this.save(this.http.put<SettingsDto>(`${this.url}/councillor-profile`, { fullName, title, ward, email, phone, officeAddress, officeHours, notifications }));
  }

  saveSettings(s: AppSettings): void {
    this.settingsState.set(s);
    this.save(this.http.put<SettingsDto>(this.url, s));
  }

  private save(request: Observable<SettingsDto>): void {
    request.subscribe({
      next: (dto) => this.apply(dto),
      error: (error: unknown) => {
        this.toast.error(apiErrorMessage(error));
        this.load().subscribe();
      }
    });
  }

  private apply(dto: SettingsDto): void {
    this.settingsState.set({ municipalReportingUrl: dto.municipalReportingUrl, councillorAssistanceEnabled: dto.councillorAssistanceEnabled });
    this.councillorState.update((current) => ({
      ...current,
      ...dto.councillor,
      notifications: dto.councillor.notifications ?? current.notifications
    }));
  }
}

const EMPTY_SUMMARY: DashboardSummary = {
  totalCases: 0, newCases: 0, openCases: 0, overdueFollowUps: 0, resolvedCases: 0, activeProjects: 0,
  byStatus: [], byCategory: [], recentCases: [], latestActivity: [], upcomingFollowUps: [], recentAnnouncements: []
};
const EMPTY_REPORTS: ReportsSummary = { totalReceived: 0, resolved: 0, outstanding: 0, overdueFollowUps: 0, byCategory: [], byStatus: [], monthlyTrend: [] };

/** Figures are calculated by the API from the database (and limited to the councillor's ward). */
@Injectable()
export class ApiDashboardService extends DashboardService {
  private readonly http = inject(HttpClient);
  private readonly toast = inject(ToastService);
  private readonly url = `${appModeConfig.apiBaseUrl}/dashboard`;
  private readonly summaryState = signal<DashboardSummary>(EMPTY_SUMMARY);
  private readonly reportsState = signal<ReportsSummary>(EMPTY_REPORTS);

  readonly summary = this.summaryState.asReadonly();
  readonly reports = this.reportsState.asReadonly();

  load(): Observable<unknown> {
    type SummaryDto = Omit<DashboardSummary, 'recentCases' | 'recentAnnouncements'> & { recentCases: CaseSummaryDto[]; recentAnnouncements: AnnouncementDto[] };
    return forkJoin([this.http.get<SummaryDto>(`${this.url}/summary`), this.http.get<ReportsSummary>(`${this.url}/reports`)]).pipe(
      tap(([summary, reports]) => {
        this.summaryState.set({
          ...summary,
          recentCases: summary.recentCases.map(mapCaseSummary),
          recentAnnouncements: summary.recentAnnouncements.map(mapAnnouncement)
        });
        this.reportsState.set(reports);
      }),
      loadOrToast(this.toast)
    );
  }
}

/**
 * The bell lists new requests waiting for review. Email/SMS/WhatsApp notifications are a later phase;
 * read state is kept for this browser session only.
 */
@Injectable()
export class ApiNotificationService extends NotificationService {
  private readonly cases = inject(CaseService);
  private readonly readIds = signal<ReadonlySet<string>>(new Set());

  readonly all = computed<Notification[]>(() =>
    this.cases
      .newestFirst()
      .filter((c) => c.status === 'received')
      .slice(0, 20)
      .map((c) => ({
        id: c.id,
        type: 'new-case',
        title: 'New request received',
        message: `${c.reference}: ${c.title}`,
        createdAt: c.submittedAt,
        read: this.readIds().has(c.id),
        link: `/admin/cases/${c.id}`
      }))
  );

  push(): void {
    // Nothing to do: the list is derived from the cases loaded from the API.
  }

  markRead(id: string): void {
    this.readIds.update((ids) => new Set([...ids, id]));
  }

  markAllRead(): void {
    this.readIds.set(new Set(this.all().map((n) => n.id)));
  }
}

interface CurrentUserDto {
  id: string;
  email: string;
  fullName: string;
  role: string;
}

/**
 * Real authentication with ASP.NET Core Identity. The session is an HttpOnly cookie that JavaScript cannot
 * read; nothing about the session is stored in localStorage. GET /auth/me also refreshes the XSRF-TOKEN cookie
 * that Angular's HttpClient sends back as the X-XSRF-TOKEN header.
 */
@Injectable()
export class ApiAuthService extends AuthService {
  private readonly http = inject(HttpClient);
  private readonly url = `${appModeConfig.apiBaseUrl}/auth`;
  private readonly state = signal<SignedInUser | null>(null);
  private session$?: Observable<boolean>;

  readonly user = this.state.asReadonly();

  ensureSession(): Observable<boolean> {
    this.session$ ??= this.fetchMe().pipe(shareReplay(1));
    return this.session$;
  }

  login(email: string, password: string): Observable<string | null> {
    return this.http.get(`${this.url}/csrf-token`).pipe(
      switchMap(() => this.http.post(`${this.url}/login`, { email, password })),
      switchMap(() => this.fetchMe()),
      switchMap((): Observable<string | null> => {
        if (this.isStaff()) return of(null);
        return this.logout().pipe(map(() => 'This area is for councillors and administrators. Resident accounts cannot sign in here.'));
      }),
      catchError((error: unknown) => of(apiErrorMessage(error, 'Sign-in failed. Please try again.')))
    );
  }

  logout(): Observable<unknown> {
    return this.http.post(`${this.url}/logout`, {}).pipe(
      catchError(() => of(null)),
      switchMap(() => this.fetchMe()),
      tap(() => this.markSignedOut())
    );
  }

  markSignedOut(): void {
    this.state.set(null);
    this.session$ = of(false);
  }

  private fetchMe(): Observable<boolean> {
    return this.http.get<CurrentUserDto>(`${this.url}/me`).pipe(
      map((user) => {
        this.state.set({ email: user.email, fullName: user.fullName, role: user.role });
        this.session$ = of(true);
        return true;
      }),
      catchError((error: unknown) => {
        if (!(error instanceof HttpErrorResponse) || error.status !== 401) {
          console.error('Could not check the sign-in session.', error);
        }
        this.state.set(null);
        return of(false);
      })
    );
  }
}
