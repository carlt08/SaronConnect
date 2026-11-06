import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { MonthlyTrendPoint } from '../../../core/models';

@Component({
  selector: 'app-trend-chart',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="trend" role="img" aria-label="Cases received and resolved per month">
      @for (p of points(); track p.label) {
        <div class="trend__col">
          <div class="trend__bars">
            <span class="trend__bar trend__bar--received" [style.height.%]="p.receivedPct" [title]="p.received + ' received'"></span>
            <span class="trend__bar trend__bar--resolved" [style.height.%]="p.resolvedPct" [title]="p.resolved + ' resolved'"></span>
          </div>
          <span class="trend__label">{{ p.label }}</span>
          <span class="trend__values">{{ p.received }} / {{ p.resolved }}</span>
        </div>
      }
    </div>
    <p class="trend__legend">
      <span><i class="trend__swatch trend__swatch--received"></i>Received</span>
      <span><i class="trend__swatch trend__swatch--resolved"></i>Resolved</span>
    </p>
  `,
  styles: `
    .trend {
      display: grid;
      grid-auto-flow: column;
      grid-auto-columns: 1fr;
      gap: 0.5rem;
      align-items: end;
    }
    .trend__col {
      display: grid;
      justify-items: center;
      gap: 0.25rem;
    }
    .trend__bars {
      display: flex;
      align-items: flex-end;
      gap: 0.2rem;
      height: 9rem;
    }
    .trend__bar {
      width: 0.9rem;
      border-radius: 0.3rem 0.3rem 0 0;
      min-height: 2px;
    }
    .trend__bar--received,
    .trend__swatch--received {
      background: var(--c-info);
    }
    .trend__bar--resolved,
    .trend__swatch--resolved {
      background: var(--c-green);
    }
    .trend__label {
      font-weight: 600;
      font-size: 0.85rem;
    }
    .trend__values {
      color: var(--c-muted);
      font-size: 0.75rem;
    }
    .trend__legend {
      display: flex;
      gap: 1rem;
      margin: 0.75rem 0 0;
      font-size: 0.85rem;
      color: var(--c-muted);
    }
    .trend__swatch {
      display: inline-block;
      width: 0.7rem;
      height: 0.7rem;
      border-radius: 3px;
      margin-right: 0.35rem;
    }
  `
})
export class TrendChartComponent {
  readonly data = input.required<MonthlyTrendPoint[]>();
  protected readonly points = computed(() => {
    const max = Math.max(1, ...this.data().flatMap((p) => [p.received, p.resolved]));
    return this.data().map((p) => ({ ...p, receivedPct: (p.received / max) * 100, resolvedPct: (p.resolved / max) * 100 }));
  });
}
