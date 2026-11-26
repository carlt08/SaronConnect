/** 'demo' uses seeded sample data in browser storage; 'api' uses the SaronConnect ASP.NET Core API. */
export type DataMode = 'demo' | 'api';

export interface AppEnvironment {
  production: boolean;
  dataMode: DataMode;
  /**
   * Keep this relative ('/api') so the browser treats the API as same-origin: the HttpOnly auth cookie
   * and Angular's built-in XSRF protection only work for same-origin requests. In development the
   * dev server proxies /api to the API (proxy.conf.json); in production serve both behind one host.
   */
  apiBaseUrl: string;
}
