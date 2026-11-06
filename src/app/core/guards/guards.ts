import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { DemoAuthService } from '../services/demo-auth.service';
import { SettingsService } from '../services/settings.service';

/** Demo-only route protection. Not a security boundary: real enforcement belongs on the API. */
export const adminGuard: CanActivateFn = (_route, state) => {
  const auth = inject(DemoAuthService);
  const router = inject(Router);
  return auth.isLoggedIn() ? true : router.createUrlTree(['/admin/login'], { queryParams: { returnUrl: state.url } });
};

/** Sends residents to the "unavailable" page when councillor assistance is switched off. */
export const assistanceGuard: CanActivateFn = () => {
  const settings = inject(SettingsService);
  const router = inject(Router);
  return settings.assistanceEnabled() ? true : router.createUrlTree(['/report/unavailable']);
};
