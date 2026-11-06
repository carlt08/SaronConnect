export type StaffRole = 'councillor' | 'assistant';

export interface NotificationPreferences {
  newCase: boolean;
  overdueFollowUp: boolean;
  weeklySummary: boolean;
}

export interface Councillor {
  id: string;
  fullName: string;
  title: string;
  role: StaffRole;
  ward: string;
  email: string;
  phone: string;
  officeAddress: string;
  officeHours: string;
  notifications: NotificationPreferences;
}

/** Settings editable by the councillor and read by the public site. */
export interface AppSettings {
  municipalReportingUrl: string;
  councillorAssistanceEnabled: boolean;
}
