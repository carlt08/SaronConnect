import { AppEnvironment } from './environment.model';

// npm start: demo mode. Use npm run start:api to work against the API instead.
export const environment: AppEnvironment = {
  production: false,
  dataMode: 'demo',
  apiBaseUrl: '/api'
};
