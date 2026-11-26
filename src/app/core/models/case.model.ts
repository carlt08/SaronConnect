import { Resident } from './resident.model';

export type CaseCategory =
  | 'water-sanitation'
  | 'roads-potholes'
  | 'electricity'
  | 'waste-dumping'
  | 'stormwater-drainage'
  | 'streetlights'
  | 'public-spaces'
  | 'infrastructure'
  | 'other';

export type CaseStatus =
  | 'received'
  | 'awaiting-review'
  | 'acknowledged'
  | 'referred'
  | 'municipal-ref-recorded'
  | 'in-progress'
  | 'awaiting-municipal-response'
  | 'resolved'
  | 'closed';

export type CasePriority = 'low' | 'medium' | 'high' | 'urgent';

export interface Attachment {
  id: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  /** Asset path or (for resident uploads) a downscaled data URL. */
  url: string;
}

/** Internal only. Never exposed to residents. */
export interface CaseNote {
  id: string;
  text: string;
  author: string;
  createdAt: string;
}

/** Resident-facing update, shown on the public tracking page. */
export interface CaseUpdate {
  id: string;
  message: string;
  status?: CaseStatus;
  author: string;
  createdAt: string;
}

export type CaseActivityType =
  | 'created'
  | 'status'
  | 'note'
  | 'update'
  | 'reference'
  | 'follow-up'
  | 'assignment'
  | 'priority'
  | 'details';

/** Internal audit trail entry. */
export interface CaseActivity {
  id: string;
  type: CaseActivityType;
  text: string;
  actor: string;
  createdAt: string;
}

export interface Case {
  id: string;
  reference: string;
  category: CaseCategory;
  title: string;
  description: string;
  location: string;
  resident: Resident;
  attachments: Attachment[];
  status: CaseStatus;
  priority: CasePriority;
  assignedTo: string;
  /** API mode only: the user id of the assigned staff member. */
  assignedToId?: string;
  municipalReference?: string;
  /** Date only: yyyy-MM-dd */
  followUpDate?: string;
  submittedAt: string;
  updatedAt: string;
  resolvedAt?: string;
  consentGivenAt: string;
  notes: CaseNote[];
  updates: CaseUpdate[];
  activity: CaseActivity[];
  isDemo: boolean;
}

export interface NewCaseRequest {
  category: CaseCategory;
  title: string;
  description: string;
  location: string;
  resident: Resident;
  attachments: Attachment[];
}

/** The only shape ever returned to the public tracking page. */
export interface PublicCaseView {
  reference: string;
  category: CaseCategory;
  title: string;
  description: string;
  location: string;
  submittedAt: string;
  updatedAt: string;
  status: CaseStatus;
  assistanceStatus: string;
  municipalReference?: string;
  updates: CaseUpdate[];
}

/** What the resident sees straight after submitting. Contains no private details. */
export interface CaseReceipt {
  reference: string;
  category: CaseCategory;
  title: string;
  location: string;
  submittedAt: string;
}

export interface AssigneeOption {
  value: string;
  label: string;
}

export interface PublicCaseStats {
  received: number;
  resolved: number;
}
