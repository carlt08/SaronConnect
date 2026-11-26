import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { EnvironmentProviders, Provider, inject, provideAppInitializer } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, firstValueFrom, forkJoin, throwError } from 'rxjs';
import { appModeConfig } from './config/app-mode.config';
import { AnnouncementService } from './services/announcement.service';
import { ApiAuthService, ApiDashboardService, ApiNotificationService, ApiSettingsService } from './services/api/api-account.services';
import { ApiCaseService } from './services/api/api-case.service';
import { ApiAnnouncementService, ApiProjectService } from './services/api/api-content.services';
import { AuthService } from './services/auth.service';
import { CaseService } from './services/case.service';
import { DashboardService } from './services/dashboard.service';
import { DemoAnnouncementService } from './services/demo/demo-announcement.service';
import { DemoAuthService } from './services/demo/demo-auth.service';
import { DemoCaseService } from './services/demo/demo-case.service';
import { DemoDashboardService } from './services/demo/demo-dashboard.service';
import { DemoNotificationService } from './services/demo/demo-notification.service';
import { DemoProjectService } from './services/demo/demo-project.service';
import { DemoSettingsService } from './services/demo/demo-settings.service';
import { NotificationService } from './services/notification.service';
import { ProjectService } from './services/project.service';
import { SettingsService } from './services/settings.service';

/**
 * Chooses the demo or API implementation of every data service from the build's data mode
 * (src/environments). Components only depend on the abstract services, so they never change.
 */
export function provideDataServices(): (Provider | EnvironmentProviders)[] {
  if (appModeConfig.dataMode === 'api') {
    return [
      { provide: CaseService, useClass: ApiCaseService },
      { provide: ProjectService, useClass: ApiProjectService },
      { provide: AnnouncementService, useClass: ApiAnnouncementService },
      { provide: SettingsService, useClass: ApiSettingsService },
      { provide: DashboardService, useClass: ApiDashboardService },
      { provide: NotificationService, useClass: ApiNotificationService },
      { provide: AuthService, useClass: ApiAuthService },
      // Before the first screen: learn who is signed in (this also issues the CSRF cookie) and load public settings.
      provideAppInitializer(() =>
        firstValueFrom(forkJoin([inject(AuthService).ensureSession(), inject(SettingsService).load()]), { defaultValue: null })
      )
    ];
  }
  return [
    { provide: CaseService, useClass: DemoCaseService },
    { provide: ProjectService, useClass: DemoProjectService },
    { provide: AnnouncementService, useClass: DemoAnnouncementService },
    { provide: SettingsService, useClass: DemoSettingsService },
    { provide: DashboardService, useClass: DemoDashboardService },
    { provide: NotificationService, useClass: DemoNotificationService },
    { provide: AuthService, useClass: DemoAuthService }
  ];
}

/** When the API reports that the session has ended, clear local state and return to the login page. */
export const sessionExpiredInterceptor: HttpInterceptorFn = (request, next) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  return next(request).pipe(
    catchError((error: unknown) => {
      const isAuthCall = request.url.includes('/auth/');
      if (error instanceof HttpErrorResponse && error.status === 401 && !isAuthCall && auth.isLoggedIn()) {
        auth.markSignedOut();
        if (router.url.startsWith('/admin')) {
          void router.navigate(['/admin/login'], { queryParams: { returnUrl: router.url } });
        }
      }
      return throwError(() => error);
    })
  );
};
