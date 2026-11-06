import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

export interface ChartDatum {
  label: string;
  value: number;
}

export const CHART_COLORS = ['#2e9e5b', '#2f7fc1', '#e0a526', '#8a63c9', '#d9534f', '#26a69a', '#7a8b99', '#e07b39', '#5b6b7c'];

@Component({
  selector: 'app-donut-chart',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="donut">
      <svg viewBox="0 0 42 42" role="img" [attr.aria-label]="ariaLabel()">
        <circle cx="21" cy="21" r="15.9155" fill="none" stroke="#eceae3" stroke-width="5" />
        @for (s of segments(); track s.label) {
          <circle
            cx="21" cy="21" r="15.9155" fill="none" stroke-width="5"
            [attr.stroke]="s.color"
            [attr.stroke-dasharray]="s.pct + ' ' + (100 - s.pct)"
            [attr.stroke-dashoffset]="s.offset"
            transform="rotate(-90 21 21)"
          />
        }
        <text x="21" y="22.5" text-anchor="middle" class="donut__total">{{ total() }}</text>
        <text x="21" y="27" text-anchor="middle" class="donut__caption">{{ centerLabel() }}</text>
      </svg>
      <ul class="legend">
        @for (s of segments(); track s.label) {
          <li><span class="dot" [style.background]="s.color"></span>{{ s.label }} <strong>{{ s.value }}</strong></li>
        }
      </ul>
    </div>
  `,
  styles: `
    .donut {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 1.25rem;
    }
    svg {
      width: 10rem;
      height: 10rem;
      flex-shrink: 0;
    }
    .donut__total {
      font-size: 7px;
      font-weight: 800;
      fill: var(--c-navy);
    }
    .donut__caption {
      font-size: 2.6px;
      fill: var(--c-muted);
    }
    .legend {
      list-style: none;
      margin: 0;
      padding: 0;
      display: grid;
      gap: 0.35rem;
      font-size: 0.9rem;
      flex: 1;
      min-width: 10rem;
    }
    .dot {
      display: inline-block;
      width: 0.7rem;
      height: 0.7rem;
      border-radius: 50%;
      margin-right: 0.5rem;
    }
  `
})
export class DonutChartComponent {
  readonly data = input.required<ChartDatum[]>();
  readonly centerLabel = input('total');
  readonly ariaLabel = input('Chart');

  protected readonly total = computed(() => this.data().reduce((sum, d) => sum + d.value, 0));
  protected readonly segments = computed(() => {
    const total = this.total() || 1;
    let consumed = 0;
    return this.data()
      .filter((d) => d.value > 0)
      .map((d, i) => {
        const pct = (d.value / total) * 100;
        const segment = { ...d, pct, offset: -consumed, color: CHART_COLORS[i % CHART_COLORS.length] };
        consumed += pct;
        return segment;
      });
  });
}
