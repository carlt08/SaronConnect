import { HttpErrorResponse } from '@angular/common/http';
import { MonoTypeOperatorFunction, Observable, OperatorFunction, catchError, of } from 'rxjs';
import {
  Announcement,
  AnnouncementCategory,
  AnnouncementPriority,
  Case,
  CaseActivityType,
  CaseCategory,
  CasePriority,
  CaseStatus,
  ContactMethod,
  Project,
  ProjectCategory,
  ProjectStatus
} from '../../models';
import { ToastService } from '../toast.service';

// Response shapes of the SaronConnect API (backend/docs/api-endpoints.md). Enum values are the same
// kebab-case strings the Angular models use; optional values arrive as null and are mapped to undefined.

export interface PagedResult<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

interface CaseUpdateDto {
  id: string;
  message: string;
  status: CaseStatus | null;
  author: string;
  createdAt: string;
}

export interface CaseSummaryDto {
  id: string;
  reference: string;
  category: CaseCategory;
  title: string;
  location: string;
  residentName: string;
  status: CaseStatus;
  priority: CasePriority;
  assignedTo: string;
  assignedToUserId: string | null;
  municipalReference: string | null;
  followUpDate: string | null;
  submittedAt: string;
  updatedAt: string;
  resolvedAt: string | null;
}

export interface CaseDto extends Omit<CaseSummaryDto, 'residentName'> {
  description: string;
  resident: { fullName: string; phone: string; email: string | null; preferredContact: ContactMethod };
  attachments: { id: string; fileName: string; mimeType: string; sizeBytes: number; url: string }[];
  consentGivenAt: string;
  notes: { id: string; text: string; author: string; createdAt: string }[];
  updates: CaseUpdateDto[];
  activity: { id: string; type: CaseActivityType; text: string; actor: string; createdAt: string }[];
}

export interface PublicCaseDto {
  reference: string;
  category: CaseCategory;
  title: string;
  description: string;
  location: string;
  submittedAt: string;
  updatedAt: string;
  status: CaseStatus;
  assistanceStatus: string;
  municipalReference: string | null;
  updates: CaseUpdateDto[];
}

export interface ProjectDto {
  id: string;
  title: string;
  description: string;
  location: string;
  category: ProjectCategory;
  status: ProjectStatus;
  progress: number;
  startDate: string;
  expectedCompletion: string;
  updatedAt: string;
  imageUrl: string;
  milestones: { id: string; title: string; targetDate: string; completed: boolean; completedDate: string | null }[];
  updates: { id: string; message: string; createdAt: string }[];
}

export interface AnnouncementDto {
  id: string;
  title: string;
  category: AnnouncementCategory;
  summary: string;
  body: string;
  publishedAt: string;
  expiresAt: string | null;
  imageUrl: string | null;
  priority: AnnouncementPriority;
  published: boolean;
}

const opt = <T>(value: T | null | undefined): T | undefined => value ?? undefined;

export function mapUpdate(u: CaseUpdateDto) {
  return { id: u.id, message: u.message, status: opt(u.status), author: u.author, createdAt: u.createdAt };
}

export function mapCase(dto: CaseDto): Case {
  return {
    id: dto.id,
    reference: dto.reference,
    category: dto.category,
    title: dto.title,
    description: dto.description,
    location: dto.location,
    resident: { ...dto.resident, email: opt(dto.resident.email) },
    attachments: dto.attachments,
    status: dto.status,
    priority: dto.priority,
    assignedTo: dto.assignedTo,
    assignedToId: dto.assignedToUserId ?? '',
    municipalReference: opt(dto.municipalReference),
    followUpDate: opt(dto.followUpDate),
    submittedAt: dto.submittedAt,
    updatedAt: dto.updatedAt,
    resolvedAt: opt(dto.resolvedAt),
    consentGivenAt: dto.consentGivenAt,
    notes: dto.notes,
    updates: dto.updates.map(mapUpdate),
    activity: dto.activity,
    isDemo: false
  };
}

/** List rows carry no notes, updates or contact details; the detail page loads those separately. */
export function mapCaseSummary(dto: CaseSummaryDto): Case {
  return {
    ...mapCase({
      ...dto,
      description: '',
      resident: { fullName: dto.residentName, phone: '', email: null, preferredContact: 'phone' },
      attachments: [],
      consentGivenAt: dto.submittedAt,
      notes: [],
      updates: [],
      activity: []
    })
  };
}

export function mapProject(dto: ProjectDto): Project {
  return {
    ...dto,
    milestones: dto.milestones.map((m) => ({ id: m.id, title: m.title, targetDate: m.targetDate, completed: m.completed, completedDate: opt(m.completedDate) })),
    isDemo: false
  };
}

export function mapAnnouncement(dto: AnnouncementDto): Announcement {
  return { ...dto, expiresAt: opt(dto.expiresAt), imageUrl: opt(dto.imageUrl), isDemo: false };
}

/** A readable message from an API error (Problem Details), suitable for a toast or a form. */
export function apiErrorMessage(error: unknown, fallback = 'Something went wrong. Please try again.'): string {
  if (!(error instanceof HttpErrorResponse)) {
    return error instanceof Error ? error.message : fallback;
  }
  if (error.status === 0) return 'The SaronConnect server could not be reached. Please check your connection and try again.';
  if (error.status === 429) return 'Too many attempts. Please wait a few minutes and try again.';

  const problem = error.error as { title?: string; detail?: string; errors?: Record<string, string[]> } | null;
  const firstValidationError = problem?.errors ? Object.values(problem.errors).flat()[0] : undefined;
  if (firstValidationError) return firstValidationError;
  if (problem?.detail) return problem.detail;
  if (error.status === 403) return 'You do not have permission to do that.';
  if (error.status === 401) return 'Your session has ended. Please sign in again.';
  return problem?.title ?? fallback;
}

/** Shows API errors as a toast and completes without a value, so a failed request never breaks the page. */
export function toastOnError<T>(toast: ToastService, fallback?: T): MonoTypeOperatorFunction<T> {
  return (source: Observable<T>) =>
    source.pipe(
      catchError((error: unknown) => {
        toast.error(apiErrorMessage(error));
        return fallback === undefined ? (of() as Observable<T>) : of(fallback);
      })
    );
}

/** For loads used by route resolvers: always emits (null on failure), because a resolver that emits nothing cancels navigation. */
export function loadOrToast<T>(toast: ToastService): OperatorFunction<T, T | null> {
  return (source: Observable<T>) =>
    source.pipe(
      catchError((error: unknown) => {
        toast.error(apiErrorMessage(error));
        return of(null);
      })
    );
}
