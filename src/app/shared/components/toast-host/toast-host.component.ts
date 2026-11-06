import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ToastService } from '../../../core/services/toast.service';
import { IconComponent } from '../icon/icon.component';

@Component({
  selector: 'app-toast-host',
  imports: [IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="toasts" aria-live="polite">
      @for (t of toasts.toasts(); track t.id) {
        <div class="toast" [class]="'toast toast--' + t.tone" [attr.role]="t.tone === 'error' ? 'alert' : 'status'">
          <app-icon [name]="t.tone === 'error' ? 'alert-circle' : t.tone === 'success' ? 'check-circle' : 'info'" />
          <span>{{ t.message }}</span>
          <button type="button" class="toast__close" aria-label="Dismiss" (click)="toasts.dismiss(t.id)"><app-icon name="x" /></button>
        </div>
      }
    </div>
  `,
  styles: `
    .toasts {
      position: fixed;
      z-index: 1000;
      left: 0.75rem;
      right: 0.75rem;
      bottom: 5.25rem;
      display: grid;
      gap: 0.5rem;
      justify-items: center;
      pointer-events: none;
    }
    .toast {
      pointer-events: auto;
      display: flex;
      align-items: center;
      gap: 0.6rem;
      max-width: 30rem;
      width: 100%;
      padding: 0.75rem 0.9rem;
      border-radius: 0.8rem;
      background: var(--c-navy);
      color: #fff;
      box-shadow: var(--shadow-lg);
      border-left: 4px solid var(--c-info);
    }
    .toast--success {
      border-left-color: var(--c-green);
    }
    .toast--error {
      border-left-color: var(--c-danger);
    }
    .toast span {
      flex: 1;
    }
    .toast__close {
      background: none;
      border: 0;
      color: inherit;
      cursor: pointer;
      padding: 0.25rem;
      display: inline-flex;
    }
    @media (min-width: 900px) {
      .toasts {
        left: auto;
        right: 1.5rem;
        bottom: 1.5rem;
        justify-items: end;
      }
    }
  `
})
export class ToastHostComponent {
  protected readonly toasts = inject(ToastService);
}
