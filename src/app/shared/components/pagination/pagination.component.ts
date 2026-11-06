import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { IconComponent } from '../icon/icon.component';

@Component({
  selector: 'app-pagination',
  imports: [IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (total() > 0) {
      <nav class="pager" aria-label="Pagination">
        <p class="pager__summary">Showing {{ from() }}-{{ to() }} of {{ total() }}</p>
        @if (pageCount() > 1) {
          <div class="pager__buttons">
            <button type="button" class="btn btn--secondary btn--sm" [disabled]="page() <= 1" (click)="go(page() - 1)" aria-label="Previous page">
              <app-icon name="chevron-left" />
            </button>
            <span class="pager__current">Page {{ page() }} of {{ pageCount() }}</span>
            <button type="button" class="btn btn--secondary btn--sm" [disabled]="page() >= pageCount()" (click)="go(page() + 1)" aria-label="Next page">
              <app-icon name="chevron-right" />
            </button>
          </div>
        }
      </nav>
    }
  `,
  styles: `
    .pager {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 0.75rem;
      padding-top: 1rem;
    }
    .pager__summary {
      margin: 0;
      color: var(--c-muted);
      font-size: 0.9rem;
    }
    .pager__buttons {
      display: flex;
      align-items: center;
      gap: 0.75rem;
    }
    .pager__current {
      font-size: 0.9rem;
    }
  `
})
export class PaginationComponent {
  readonly page = input.required<number>();
  readonly pageSize = input.required<number>();
  readonly total = input.required<number>();
  readonly pageChange = output<number>();

  protected readonly pageCount = computed(() => Math.max(1, Math.ceil(this.total() / this.pageSize())));
  protected readonly from = computed(() => (this.page() - 1) * this.pageSize() + 1);
  protected readonly to = computed(() => Math.min(this.total(), this.page() * this.pageSize()));

  protected go(page: number): void {
    this.pageChange.emit(Math.max(1, Math.min(this.pageCount(), page)));
  }
}
