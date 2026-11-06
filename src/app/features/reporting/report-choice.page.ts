import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MunicipalReportingService } from '../../core/services/municipal-reporting.service';
import { IconComponent } from '../../shared/components/icon/icon.component';
import { EmergencyNoticeComponent } from '../../shared/components/emergency-notice/emergency-notice.component';
import { PageHeaderComponent } from '../../shared/components/page-header/page-header.component';

@Component({
  selector: 'app-report-choice-page',
  imports: [RouterLink, PageHeaderComponent, IconComponent, EmergencyNoticeComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-header eyebrow="Report an Issue" title="How would you like to report this issue?" subtitle="Choose one option. You can always come back and try the other." />

    <section class="section">
      <div class="container stack">
        <app-emergency-notice [compact]="true" />

        <div class="grid grid--2 options">
          <article class="card card--pad option">
            <span class="kpi__icon kpi__icon--info option__icon"><app-icon name="external-link" size="1.75rem" /></span>
            <p class="eyebrow">Option 1</p>
            <h2>Report directly to the municipality</h2>
            <p class="muted">
              Submit your service delivery issue directly to Drakenstein Municipality through its official SeeClickFix reporting platform.
            </p>
            <ul class="ticks small">
              <li>Opens the official municipal website in a new tab</li>
              <li>The municipality manages your report and any ticket</li>
              <li>No SaronConnect case is created</li>
            </ul>
            <a routerLink="/report/municipality" class="btn btn--primary btn--lg btn--block">
              Continue to SeeClickFix <app-icon name="arrow-right" />
            </a>
          </article>

          <article class="card card--pad option" [class.option--disabled]="!municipal.assistanceEnabled()">
            <span class="kpi__icon option__icon"><app-icon name="users" size="1.75rem" /></span>
            <p class="eyebrow">Option 2</p>
            <h2>Request councillor assistance</h2>
            <p class="muted">Would you like the ward councillor to help follow up on this issue?</p>
            <ul class="ticks small">
              <li>Short form: about two minutes, photos optional</li>
              <li>You receive a SaronConnect reference to track progress</li>
              <li>Does not automatically create a municipal service ticket</li>
            </ul>
            @if (municipal.assistanceEnabled()) {
              <a routerLink="/report/councillor" class="btn btn--secondary btn--lg btn--block">
                Request Councillor Assistance <app-icon name="arrow-right" />
              </a>
            } @else {
              <div class="alert alert--warning" role="status">
                <app-icon name="alert-triangle" />
                <div>Councillor assistance is currently unavailable. <a routerLink="/report/unavailable">See what you can do instead</a>.</div>
              </div>
              <button type="button" class="btn btn--secondary btn--lg btn--block" disabled>Request Councillor Assistance</button>
            }
          </article>
        </div>

        <p class="muted small text-center">
          Please do not include sensitive or confidential complaints in an online report. Contact the ward office directly instead.
        </p>
      </div>
    </section>
  `,
  styles: `
    .option {
      display: flex;
      flex-direction: column;
      gap: 0.25rem;
    }
    .option h2 {
      font-size: 1.4rem;
    }
    .option__icon {
      align-self: flex-start;
      margin-bottom: 0.5rem;
    }
    .option--disabled {
      background: var(--c-surface-alt);
    }
    .ticks {
      list-style: none;
      margin: 0.5rem 0 1.25rem;
      padding: 0;
      display: grid;
      gap: 0.4rem;
      flex: 1;
    }
    .ticks li {
      padding-left: 1.4rem;
      position: relative;
    }
    .ticks li::before {
      content: '';
      position: absolute;
      left: 0.2rem;
      top: 0.45rem;
      width: 0.55rem;
      height: 0.3rem;
      border-left: 2px solid var(--c-green);
      border-bottom: 2px solid var(--c-green);
      transform: rotate(-45deg);
    }
    .option .btn {
      margin-top: auto;
    }
    .option .alert {
      margin-bottom: 0.75rem;
    }
  `
})
export class ReportChoicePage {
  protected readonly municipal = inject(MunicipalReportingService);
}
