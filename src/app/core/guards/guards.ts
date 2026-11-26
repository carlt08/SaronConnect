import { inject } from '@angular/core';
import { ActivatedRouteSnapshot, CanActivateFn, ResolveFn, Router } from '@angular/router';
import { forkJoin, map } from 'rxjs';
import { AnnouncementService } from '../services/announcement.service';
import { AuthService } from '../services/auth.service';
import { CaseService } from '../services/case.service';
import { DashboardService } from '../services/dashboard.service';
import { ProjectService } from '../services/project.service';
import { SettingsService } from '../services/settings.service';

/**
 * Keeps signed-out users and residents out of the admin area. This is a convenience for the user interface;
 * in API mode the real security boundary is the API, which checks the role on every request.
 */
export const adminGuard: CanActivateFn = (_route, state) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  return auth
    .ensureSession()
    .pipe(map(() => (auth.isStaff() ? true : router.createUrlTree(['/admin/login'], { queryParams: { returnUrl: state.url } }))));
};

/** Sends residents to the "unavailable" page when councillor assistance is switched off. */
export const assistanceGuard: CanActivateFn = () => {
  const settings = inject(SettingsService);
  const router = inject(Router);
  return settings.assistanceEnabled() ? true : router.createUrlTree(['/report/unavailable']);
};

// Route resolvers load data before an admin page opens. In demo mode they complete immediately.

export const loadStaffData: ResolveFn<unknown> = () => forkJoin([inject(CaseService).load(), inject(AnnouncementService).load()]);
export const loadCases: ResolveFn<unknown> = () => inject(CaseService).load();
export const loadCase: ResolveFn<unknown> = (route: ActivatedRouteSnapshot) => inject(CaseService).loadOne(route.paramMap.get('id') ?? '');
export const loadDashboard: ResolveFn<unknown> = () => inject(DashboardService).load();
export const loadProjects: ResolveFn<unknown> = () => inject(ProjectService).load();
export const loadAnnouncements: ResolveFn<unknown> = () => inject(AnnouncementService).load();
