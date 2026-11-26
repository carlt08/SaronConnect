import { isDemoMode } from './app-mode.config';

/**
 * Central application configuration.
 * The values under "defaults" seed the demo settings; the councillor can change
 * them at runtime in Admin > Settings (stored in the browser).
 */
export const saronConfig = {
  demoMode: isDemoMode,
  municipalReportingUrl: 'https://www.drakenstein.gov.za/sites/dw/SitePages/SeeClickFix.aspx',
  councillorAssistanceEnabled: true,

  municipalityName: 'Drakenstein Municipality',
  municipalWebsite: 'https://www.drakenstein.gov.za',
  emergencyNumber: '080 131 3553',
  emergencyTel: 'tel:0801313553',
  toBeConfirmed: 'To be confirmed',

  demoLogin: {
    email: 'councillor@demo.saronconnect.local',
    password: 'demo1234'
  },

  upload: {
    maxFiles: 3,
    maxFileBytes: 8 * 1024 * 1024,
    acceptedTypes: ['image/jpeg', 'image/png', 'image/webp'],
    maxDimension: 1000,
    jpegQuality: 0.72
  },

  assignees: ['Ward Councillor', 'Ward Office Assistant', 'Ward Committee Liaison']
};
