import { AppEnvironment } from './environment.model';

// Local development against the API: npm run start:api (proxies /api to https://localhost:7001).
export const environment: AppEnvironment = {
  production: false,
  dataMode: 'api',
  apiBaseUrl: '/api'
};
