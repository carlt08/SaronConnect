import { AppEnvironment } from './environment.model';

// Production build in API mode: ng build --configuration api
export const environment: AppEnvironment = {
  production: true,
  dataMode: 'api',
  apiBaseUrl: '/api'
};
