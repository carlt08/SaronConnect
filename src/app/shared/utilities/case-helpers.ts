import { Case, CaseStatus } from '../../core/models';
import { todayDateOnly } from './dates';

const CLOSED: CaseStatus[] = ['resolved', 'closed'];
const NEW: CaseStatus[] = ['received', 'awaiting-review'];

export function isClosedStatus(status: CaseStatus): boolean {
  return CLOSED.includes(status);
}

export function isOpenCase(c: Case): boolean {
  return !isClosedStatus(c.status);
}

export function isNewCase(c: Case): boolean {
  return NEW.includes(c.status);
}

export function isOverdueFollowUp(c: Case, today = todayDateOnly()): boolean {
  return isOpenCase(c) && !!c.followUpDate && c.followUpDate < today;
}

/** Resident-facing description of councillor assistance, derived from the case status. */
export function assistanceStatusLabel(status: CaseStatus): string {
  switch (status) {
    case 'received':
    case 'awaiting-review':
      return 'Requested - waiting for the councillor\u2019s office to review';
    case 'resolved':
    case 'closed':
      return 'Assistance completed';
    default:
      return 'Councillor is following up';
  }
}
