import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { ChartDatum } from './donut-chart.component';

@Component({
  selector: 'app-bar-chart',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ul class="bars">
      @for (row of rows(); track row.label) {
        <li>
          <span class="bars__label">{{ row.label }}</span>
          <span class="bars__track"><span class="bars__fill" [style.width.%]="row.pct"></span></span>
          <strong class="bars__value">{{ row.value }}</strong>
        </li>
      }
    </ul>
  `,
  styles: `
    .bars {
      list-style: none;
      margin: 0;
      padding: 0;
      display: grid;
      gap: 0.7rem;
    }
    li {
      display: grid;
      grid-template-columns: minmax(0, 1fr) 3rem;
      grid-template-areas: 'label value' 'track track';
      gap: 0.25rem 0.5rem;
      align-items: center;
      font-size: 0.9rem;
    }
    .bars__label {
      grid-area: label;
    }
    .bars__value {
      grid-area: value;
      text-align: right;
    }
    .bars__track {
      grid-area: track;
      height: 0.55rem;
      border-radius: 999px;
      background: var(--c-border);
      overflow: hidden;
    }
    .bars__fill {
      display: block;
      height: 100%;
      border-radius: 999px;
      background: var(--c-green);
      min-width: 2px;
    }
    @media (min-width: 600px) {
      li {
        grid-template-columns: 11rem 1fr 2.5rem;
        grid-template-areas: 'label track value';
      }
    }
  `
})
export class BarChartComponent {
  readonly data = input.required<ChartDatum[]>();
  protected readonly rows = computed(() => {
    const max = Math.max(1, ...this.data().map((d) => d.value));
    return this.data().map((d) => ({ ...d, pct: (d.value / max) * 100 }));
  });
}
