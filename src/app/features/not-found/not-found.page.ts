import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { EmptyStateComponent } from '../../shared/components/empty-state/empty-state.component';

@Component({
  selector: 'app-not-found-page',
  imports: [RouterLink, EmptyStateComponent],
  template: `
    <section class="section">
      <div class="container">
        <app-empty-state icon="compass" title="We could not find that page" message="The link may be broken or the page may have moved.">
          <a routerLink="/" class="btn btn--primary">Go to the home page</a>
          <a routerLink="/report" class="btn btn--secondary">Report an Issue</a>
        </app-empty-state>
      </div>
    </section>
  `
})
export class NotFoundPage {}
