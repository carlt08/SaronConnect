import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import {
  ANNOUNCEMENT_CATEGORIES,
  ANNOUNCEMENT_PRIORITIES,
  CASE_CATEGORIES,
  CASE_PRIORITIES,
  CASE_STATUSES,
  Option,
  PROJECT_CATEGORIES,
  PROJECT_STATUSES
} from '../../../core/config/labels.config';

export type BadgeKind =
  | 'caseStatus'
  | 'casePriority'
  | 'caseCategory'
  | 'projectStatus'
  | 'projectCategory'
  | 'announcementCategory'
  | 'announcementPriority';

const LISTS: Record<BadgeKind, readonly Option[]> = {
  caseStatus: CASE_STATUSES,
  casePriority: CASE_PRIORITIES,
  caseCategory: CASE_CATEGORIES,
  projectStatus: PROJECT_STATUSES,
  projectCategory: PROJECT_CATEGORIES,
  announcementCategory: ANNOUNCEMENT_CATEGORIES,
  announcementPriority: ANNOUNCEMENT_PRIORITIES
};

@Component({
  selector: 'app-badge',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<span class="badge" [class]="'badge badge--' + option().tone">{{ option().label }}</span>`,
  styles: `
    :host {
      display: inline-flex;
    }
  `
})
export class BadgeComponent {
  readonly kind = input.required<BadgeKind>();
  readonly value = input.required<string>();

  protected readonly option = computed<Option>(
    () => LISTS[this.kind()].find((o) => o.value === this.value()) ?? { value: this.value(), label: this.value(), tone: 'neutral' }
  );
}
