import { environment } from '../../../environments/environment';

/**
 * Single place that decides where data comes from. Set per build configuration in src/environments
 * (there is deliberately no runtime switch, so the mode cannot be changed from the browser).
 *
 * - demo: seeded sample data stored in this browser. No API calls.
 * - api:  the SaronConnect ASP.NET Core API (see backend/README.md).
 */
export const appModeConfig = {
  dataMode: environment.dataMode,
  apiBaseUrl: environment.apiBaseUrl
} as const;

export const isDemoMode = appModeConfig.dataMode === 'demo';
