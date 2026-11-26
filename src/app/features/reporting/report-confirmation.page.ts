import { DatePipe } from '@angular/common';
import { Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CASE_CATEGORIES, labelOf } from '../../core/config/labels.config';
import { CaseService } from '../../core/services/case.service';
import { ToastService } from '../../core/services/toast.service';
import { IconComponent } from '../../shared/components/icon/icon.component';
import { EmptyStateComponent } from '../../shared/components/empty-state/empty-state.component';

@Component({
  selector: 'app-report-confirmation-page',
  imports: [RouterLink, DatePipe, IconComponent, EmptyStateComponent],
  template: `
    <section class="section">
      <div class="container narrow stack">
        @if (found(); as c) {
          <div class="card card--pad confirm">
            <span class="confirm__tick"><app-icon name="check" size="2rem" /></span>
            <h1>Request submitted</h1>
            <p class="muted">Thank you. Please keep your reference number safe. You will need it to track progress.</p>

            <div class="ref" aria-live="polite">
              <span class="small muted">Your SaronConnect reference</span>
              <strong class="ref__code">{{ c.reference }}</strong>
              <button type="button" class="btn btn--secondary btn--sm" (click)="copy(c.reference)"><app-icon name="clipboard" /> Copy</button>
            </div>

            <div class="alert alert--warning" role="note">
              <app-icon name="info" />
              <div>
                Your request has been submitted to SaronConnect for councillor assistance. <strong>This does not automatically create an official municipal service ticket.</strong>
              </div>
            </div>

            <dl class="facts facts--2 summary">
              <div><dt>Category</dt><dd>{{ categoryLabel() }}</dd></div>
              <div><dt>Submitted</dt><dd>{{ c.submittedAt | date: 'd MMM y, HH:mm' }}</dd></div>
              <div><dt>Issue</dt><dd>{{ c.title }}</dd></div>
              <div><dt>Location</dt><dd>{{ c.location }}</dd></div>
            </dl>

            <h2>What happens next</h2>
            <ol class="next">
              <li>The ward councillor's office reviews your request.</li>
              <li>If the matter needs municipal action, the councillor can refer it and record a municipal reference.</li>
              <li>You can follow every public update using your reference number.</li>
            </ol>

            <div class="row">
              <a [routerLink]="['/track', c.reference]" class="btn btn--primary btn--lg">Track this request</a>
              <a routerLink="/" class="btn btn--secondary btn--lg">Back to home</a>
            </div>
          </div>
        } @else {
          <app-empty-state icon="search" title="We could not show this request" message="The confirmation is only shown straight after you submit. Use your reference number on the tracking page instead.">
            <a routerLink="/track" class="btn btn--primary">Track a request</a>
          </app-empty-state>
        }
      </div>
    </section>
  `,
  styles: `
    .narrow {
      max-width: 42rem;
    }
    .confirm {
      text-align: center;
    }
    .confirm > * {
      text-align: left;
    }
    .confirm__tick {
      display: inline-flex;
      padding: 1rem;
      border-radius: 50%;
      background: var(--c-green);
      color: #fff;
      margin: 0 auto 0.75rem;
      align-self: center;
    }
    .confirm h1,
    .confirm > p {
      text-align: center;
    }
    .ref {
      display: grid;
      justify-items: center;
      gap: 0.5rem;
      padding: 1.25rem;
      margin-bottom: 1rem;
      border: 2px dashed var(--c-green);
      border-radius: var(--radius);
      background: var(--c-green-soft);
    }
    .ref__code {
      font-size: clamp(1.6rem, 7vw, 2.2rem);
      letter-spacing: 0.04em;
      color: var(--c-navy);
    }
    .summary {
      margin: 1.25rem 0;
    }
    .next {
      padding-left: 1.25rem;
      margin: 0 0 1.5rem;
      display: grid;
      gap: 0.4rem;
    }
    .confirm {
      display: flex;
      flex-direction: column;
    }
  `
})
export class ReportConfirmationPage {
  private readonly cases = inject(CaseService);
  private readonly toast = inject(ToastService);

  readonly reference = input.required<string>();
  protected readonly found = computed(() => this.cases.receipt(this.reference()));
  protected readonly categoryLabel = computed(() => labelOf(CASE_CATEGORIES, this.found()?.category));

  protected async copy(reference: string): Promise<void> {
    try {
      await navigator.clipboard.writeText(reference);
      this.toast.success('Reference copied.');
    } catch {
      this.toast.info('Please copy the reference manually.');
    }
  }
}
