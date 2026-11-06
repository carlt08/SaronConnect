import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { ConfirmHostComponent } from './shared/components/confirm-host/confirm-host.component';
import { ToastHostComponent } from './shared/components/toast-host/toast-host.component';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, ToastHostComponent, ConfirmHostComponent],
  template: `
    <button type="button" class="skip-link" (click)="focusMain()">Skip to main content</button>
    <router-outlet />
    <app-toast-host />
    <app-confirm-host />
  `
})
export class App {
  protected focusMain(): void {
    const main = document.getElementById('main');
    main?.focus();
    main?.scrollIntoView();
  }
}
