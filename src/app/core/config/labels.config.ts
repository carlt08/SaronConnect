import {
  AnnouncementCategory,
  AnnouncementPriority,
  CaseCategory,
  CasePriority,
  CaseStatus,
  ContactMethod,
  ProjectCategory,
  ProjectStatus
} from '../models';

export type Tone = 'neutral' | 'info' | 'success' | 'warning' | 'danger' | 'accent';

export interface Option<T extends string = string> {
  value: T;
  label: string;
  tone: Tone;
}

export interface CategoryOption extends Option<CaseCategory> {
  icon: string;
  hint: string;
}

export const CASE_CATEGORIES: CategoryOption[] = [
  { value: 'water-sanitation', label: 'Water and Sanitation', tone: 'info', icon: 'droplet', hint: 'Leaks, burst pipes, no water, sewer problems' },
  { value: 'roads-potholes', label: 'Roads and Potholes', tone: 'neutral', icon: 'road', hint: 'Potholes, damaged road surfaces, road markings' },
  { value: 'electricity', label: 'Electricity', tone: 'warning', icon: 'zap', hint: 'Faulty supply, damaged poles or meters (not emergencies)' },
  { value: 'waste-dumping', label: 'Waste and Illegal Dumping', tone: 'success', icon: 'trash', hint: 'Missed collections, illegal dumping' },
  { value: 'stormwater-drainage', label: 'Stormwater and Drainage', tone: 'info', icon: 'layers', hint: 'Blocked drains, flooding, overflow' },
  { value: 'streetlights', label: 'Streetlights', tone: 'warning', icon: 'lightbulb', hint: 'Lights that are out, flickering or damaged' },
  { value: 'public-spaces', label: 'Public Spaces', tone: 'success', icon: 'leaf', hint: 'Parks, verges, playgrounds, public facilities' },
  { value: 'infrastructure', label: 'Infrastructure', tone: 'neutral', icon: 'building', hint: 'Pavements, walkways, municipal structures' },
  { value: 'other', label: 'Other', tone: 'neutral', icon: 'clipboard', hint: 'Something else that affects the community' }
];

export interface StatusOption extends Option<CaseStatus> {
  /** Default resident-facing message when the status is set. */
  publicMessage: string;
}

export const CASE_STATUSES: StatusOption[] = [
  { value: 'received', label: 'Received by SaronConnect', tone: 'info', publicMessage: 'Your request has been received by SaronConnect.' },
  { value: 'awaiting-review', label: 'Awaiting Review', tone: 'warning', publicMessage: 'Your request is waiting to be reviewed by the councillor\u2019s office.' },
  { value: 'acknowledged', label: 'Acknowledged', tone: 'accent', publicMessage: 'The councillor\u2019s office has reviewed and acknowledged your request.' },
  { value: 'referred', label: 'Referred to Municipality', tone: 'accent', publicMessage: 'Your request has been referred to the municipality for action.' },
  { value: 'municipal-ref-recorded', label: 'Municipal Reference Recorded', tone: 'accent', publicMessage: 'A municipal reference number has been recorded for this matter.' },
  { value: 'in-progress', label: 'In Progress', tone: 'info', publicMessage: 'Work on this matter is in progress.' },
  { value: 'awaiting-municipal-response', label: 'Awaiting Municipal Response', tone: 'warning', publicMessage: 'We are waiting for a response from the municipality.' },
  { value: 'resolved', label: 'Resolved', tone: 'success', publicMessage: 'This matter has been marked as resolved.' },
  { value: 'closed', label: 'Closed', tone: 'neutral', publicMessage: 'This request has been closed.' }
];

export const CASE_PRIORITIES: Option<CasePriority>[] = [
  { value: 'low', label: 'Low', tone: 'neutral' },
  { value: 'medium', label: 'Medium', tone: 'info' },
  { value: 'high', label: 'High', tone: 'warning' },
  { value: 'urgent', label: 'Urgent', tone: 'danger' }
];

export const PROJECT_STATUSES: Option<ProjectStatus>[] = [
  { value: 'proposed', label: 'Proposed', tone: 'neutral' },
  { value: 'awaiting-approval', label: 'Awaiting Approval', tone: 'warning' },
  { value: 'awaiting-funding', label: 'Awaiting Funding', tone: 'warning' },
  { value: 'approved', label: 'Approved', tone: 'accent' },
  { value: 'in-progress', label: 'In Progress', tone: 'info' },
  { value: 'delayed', label: 'Delayed', tone: 'danger' },
  { value: 'completed', label: 'Completed', tone: 'success' }
];

export const PROJECT_CATEGORIES: Option<ProjectCategory>[] = [
  { value: 'roads', label: 'Roads', tone: 'neutral' },
  { value: 'water', label: 'Water', tone: 'info' },
  { value: 'community-facilities', label: 'Community Facilities', tone: 'accent' },
  { value: 'public-spaces', label: 'Public Spaces', tone: 'success' },
  { value: 'lighting', label: 'Lighting', tone: 'warning' },
  { value: 'stormwater', label: 'Stormwater', tone: 'info' }
];

export const ANNOUNCEMENT_CATEGORIES: Option<AnnouncementCategory>[] = [
  { value: 'meeting', label: 'Community Meeting', tone: 'accent' },
  { value: 'service-interruption', label: 'Service Interruption', tone: 'warning' },
  { value: 'roads', label: 'Road Maintenance', tone: 'neutral' },
  { value: 'cleanup', label: 'Clean-up', tone: 'success' },
  { value: 'event', label: 'Local Event', tone: 'info' },
  { value: 'development', label: 'Development Update', tone: 'accent' },
  { value: 'general', label: 'General Notice', tone: 'neutral' }
];

export const ANNOUNCEMENT_PRIORITIES: Option<AnnouncementPriority>[] = [
  { value: 'normal', label: 'Normal', tone: 'neutral' },
  { value: 'important', label: 'Important', tone: 'warning' },
  { value: 'urgent', label: 'Urgent', tone: 'danger' }
];

export const CONTACT_METHODS: Option<ContactMethod>[] = [
  { value: 'phone', label: 'Phone call', tone: 'neutral' },
  { value: 'whatsapp', label: 'WhatsApp message', tone: 'neutral' },
  { value: 'sms', label: 'SMS', tone: 'neutral' },
  { value: 'email', label: 'Email', tone: 'neutral' }
];

/** Order used for case progress ladders and status dropdowns. */
export const CASE_STATUS_ORDER: CaseStatus[] = CASE_STATUSES.map((s) => s.value);

export function findOption<T extends string>(list: readonly Option<T>[], value: T | string | undefined | null): Option<T> | undefined {
  return list.find((o) => o.value === value);
}

export function labelOf<T extends string>(list: readonly Option<T>[], value: T | string | undefined | null): string {
  return findOption(list, value)?.label ?? String(value ?? '');
}
