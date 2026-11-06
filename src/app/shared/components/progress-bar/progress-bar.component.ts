import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

@Component({
  selector: 'app-progress-bar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="progress" role="progressbar" [attr.aria-valuenow]="clamped()" aria-valuemin="0" aria-valuemax="100" [attr.aria-label]="label()">
      <div class="progress__fill" [class]="'progress__fill progress__fill--' + tone()" [style.width.%]="clamped()"></div>
    </div>
  `,
  styles: `
    :host {
      display: block;
    }
    .progress {
      height: 0.6rem;
      border-radius: 999px;
      background: var(--c-border);
      overflow: hidden;
    }
    .progress__fill {
      height: 100%;
      border-radius: 999px;
      background: var(--c-green);
      transition: width 0.4s ease;
    }
    .progress__fill--danger {
      background: var(--c-danger);
    }
    .progress__fill--info {
      background: var(--c-info);
    }
    .progress__fill--warning {
      background: var(--c-warning);
    }
  `
})
export class ProgressBarComponent {
  readonly value = input.required<number>();
  readonly tone = input<'success' | 'danger' | 'info' | 'warning'>('success');
  readonly label = input('Progress');
  protected readonly clamped = computed(() => Math.max(0, Math.min(100, Math.round(this.value()))));
}
