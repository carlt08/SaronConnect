import { AppEnvironment } from './environment.model';

// Default production build: demo mode (sample data in the browser, no API calls).
// For the real system build with: ng build --configuration api
export const environment: AppEnvironment = {
  production: true,
  dataMode: 'demo',
  apiBaseUrl: '/api'
};
