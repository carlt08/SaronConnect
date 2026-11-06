import { ChangeDetectionStrategy, Component, computed, input, linkedSignal } from '@angular/core';
import { IMAGES } from '../../../core/config/images.config';

@Component({
  selector: 'app-safe-image',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<img [src]="current()" [alt]="alt()" [attr.loading]="eager() ? 'eager' : 'lazy'" decoding="async" (error)="failed.set(true)" />`,
  styles: `
    :host {
      display: block;
      overflow: hidden;
      background: var(--c-surface-alt);
    }
    img {
      display: block;
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
  `
})
export class SafeImageComponent {
  readonly src = input<string | undefined>();
  readonly alt = input.required<string>();
  readonly fallback = input(IMAGES.placeholders.image);
  readonly eager = input(false);

  protected readonly failed = linkedSignal<string | undefined, boolean>({ source: this.src, computation: () => false });
  protected readonly current = computed(() => (!this.src() || this.failed() ? this.fallback() : (this.src() as string)));
}
