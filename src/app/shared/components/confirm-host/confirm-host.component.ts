import { ChangeDetectionStrategy, Component, ElementRef, effect, inject, viewChild } from '@angular/core';
import { ConfirmService } from '../../../core/services/confirm.service';

/** Uses the native <dialog> element for built-in focus trapping and Escape handling. */
@Component({
  selector: 'app-confirm-host',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <dialog #dlg class="confirm" aria-labelledby="confirm-title" (cancel)="onCancel($event)" (click)="onBackdrop($event)">
      @if (confirm.request(); as req) {
        <div class="confirm__body">
          <h2 id="confirm-title">{{ req.title }}</h2>
          <p>{{ req.message }}</p>
          <div class="confirm__actions">
            <button type="button" class="btn btn--secondary" (click)="confirm.answer(false)">{{ req.cancelLabel }}</button>
            <button type="button" class="btn" [class.btn--danger]="req.danger" [class.btn--primary]="!req.danger" (click)="confirm.answer(true)" autofocus>
              {{ req.confirmLabel }}
            </button>
          </div>
        </div>
      }
    </dialog>
  `,
  styles: `
    .confirm {
      border: 0;
      padding: 0;
      border-radius: 1.1rem;
      width: min(26rem, calc(100vw - 2rem));
      box-shadow: var(--shadow-lg);
      color: var(--c-text);
    }
    .confirm::backdrop {
      background: rgba(15, 42, 67, 0.55);
    }
    .confirm__body {
      padding: 1.5rem;
    }
    h2 {
      margin: 0 0 0.5rem;
      font-size: 1.25rem;
    }
    p {
      margin: 0 0 1.25rem;
      color: var(--c-muted);
    }
    .confirm__actions {
      display: flex;
      justify-content: flex-end;
      gap: 0.6rem;
      flex-wrap: wrap;
    }
  `
})
export class ConfirmHostComponent {
  protected readonly confirm = inject(ConfirmService);
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dlg');

  constructor() {
    effect(() => {
      const open = this.confirm.request() !== null;
      const el = this.dialog().nativeElement;
      if (open && !el.open) {
        el.showModal();
      } else if (!open && el.open) {
        el.close();
      }
    });
  }

  protected onCancel(event: Event): void {
    event.preventDefault();
    this.confirm.answer(false);
  }

  protected onBackdrop(event: MouseEvent): void {
    if (event.target === this.dialog().nativeElement) {
      this.confirm.answer(false);
    }
  }
}
