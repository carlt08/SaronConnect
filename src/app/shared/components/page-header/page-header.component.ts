import { ChangeDetectionStrategy, Component, input } from '@angular/core';

@Component({
  selector: 'app-page-header',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header class="page-header">
      <div class="container page-header__inner">
        <div>
          @if (eyebrow()) {
            <p class="eyebrow">{{ eyebrow() }}</p>
          }
          <h1>{{ title() }}</h1>
          @if (subtitle()) {
            <p class="page-header__subtitle">{{ subtitle() }}</p>
          }
        </div>
        <div class="page-header__actions"><ng-content /></div>
      </div>
    </header>
  `,
  styles: `
    .page-header {
      background: linear-gradient(180deg, var(--c-green-soft), var(--c-bg));
      padding: 2rem 0 1.5rem;
      border-bottom: 1px solid var(--c-border);
    }
    .page-header__inner {
      display: flex;
      flex-wrap: wrap;
      align-items: flex-end;
      justify-content: space-between;
      gap: 1rem;
    }
    h1 {
      margin: 0;
      font-size: clamp(1.75rem, 5vw, 2.6rem);
    }
    .page-header__subtitle {
      margin: 0.5rem 0 0;
      max-width: 42rem;
      color: var(--c-muted);
      font-size: 1.05rem;
    }
    .page-header__actions {
      display: flex;
      gap: 0.5rem;
      flex-wrap: wrap;
    }
    @media (min-width: 900px) {
      .page-header {
        padding: 3rem 0 2rem;
      }
    }
  `
})
export class PageHeaderComponent {
  readonly title = input.required<string>();
  readonly subtitle = input('');
  readonly eyebrow = input('');
}
