import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { IconComponent } from '../icon/icon.component';

@Component({
  selector: 'app-empty-state',
  imports: [IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="empty">
      <span class="empty__icon"><app-icon [name]="icon()" size="1.75rem" /></span>
      <h3>{{ title() }}</h3>
      @if (message()) {
        <p>{{ message() }}</p>
      }
      <div class="empty__actions"><ng-content /></div>
    </div>
  `,
  styles: `
    .empty {
      text-align: center;
      padding: 2.5rem 1.25rem;
      color: var(--c-muted);
    }
    .empty__icon {
      display: inline-flex;
      padding: 0.9rem;
      border-radius: 50%;
      background: var(--c-green-soft);
      color: var(--c-green-dark);
      margin-bottom: 0.75rem;
    }
    h3 {
      margin: 0 0 0.25rem;
      color: var(--c-text);
      font-size: 1.1rem;
    }
    p {
      margin: 0 auto;
      max-width: 28rem;
    }
    .empty__actions {
      margin-top: 1rem;
      display: flex;
      gap: 0.5rem;
      justify-content: center;
      flex-wrap: wrap;
    }
  `
})
export class EmptyStateComponent {
  readonly icon = input('search');
  readonly title = input.required<string>();
  readonly message = input('');
}
