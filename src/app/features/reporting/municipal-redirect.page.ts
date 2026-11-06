import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MunicipalReportingService } from '../../core/services/municipal-reporting.service';
import { EmergencyNoticeComponent } from '../../shared/components/emergency-notice/emergency-notice.component';
import { IconComponent } from '../../shared/components/icon/icon.component';
import { PageHeaderComponent } from '../../shared/components/page-header/page-header.component';

@Component({
  selector: 'app-municipal-redirect-page',
  imports: [RouterLink, PageHeaderComponent, IconComponent, EmergencyNoticeComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-header eyebrow="Option 1" title="Report directly to the municipality" subtitle="You will complete your report on the official SeeClickFix platform." />

    <section class="section">
      <div class="container narrow stack">
        <app-emergency-notice [compact]="true" />

        <div class="card card--pad stack">
          <h2>Before you continue</h2>
          <ul class="steps">
            <li>
              <span class="steps__n">1</span>
              <span>The official {{ municipal.municipalityName }} reporting page opens in a <strong>new browser tab</strong>.</span>
            </li>
            <li>
              <span class="steps__n">2</span>
              <span>You must <strong>complete the reporting process on SeeClickFix</strong>. Nothing is submitted until you do.</span>
            </li>
            <li>
              <span class="steps__n">3</span>
              <span>Any ticket or reference number comes from the municipality. <strong>SaronConnect does not create a case or a reference</strong> for this route and cannot see your report.</span>
            </li>
          </ul>

          @if (municipal.hasValidUrl()) {
            <a
              class="btn btn--primary btn--lg btn--block"
              [href]="municipal.reportingUrl()"
              target="_blank"
              rel="noopener noreferrer"
              (click)="opened.set(true)"
            >
              Continue to SeeClickFix <app-icon name="external-link" />
            </a>
          } @else {
            <div class="alert alert--danger" role="alert">
              <app-icon name="alert-circle" />
              <div>The municipal reporting link is not configured correctly. Please contact the ward office.</div>
            </div>
          }

          @if (opened()) {
            <div class="alert alert--success" role="status">
              <app-icon name="check-circle" />
              <div>
                SeeClickFix should now be open in a new tab. Remember to finish your report there. No SaronConnect request has been created.
                If you would also like the councillor to follow up, you can <a routerLink="/report/councillor">request councillor assistance</a>.
              </div>
            </div>
          }
        </div>

        <p><a routerLink="/report"><app-icon name="arrow-left" /> Back to reporting options</a></p>
      </div>
    </section>
  `,
  styles: `
    .narrow {
      max-width: 44rem;
    }
    .steps {
      list-style: none;
      margin: 0;
      padding: 0;
      display: grid;
      gap: 1rem;
    }
    .steps li {
      display: flex;
      gap: 0.8rem;
      align-items: flex-start;
    }
    .steps__n {
      flex-shrink: 0;
      display: inline-flex;
      width: 1.9rem;
      height: 1.9rem;
      align-items: center;
      justify-content: center;
      border-radius: 50%;
      background: var(--c-green-soft);
      color: var(--c-green-dark);
      font-weight: 800;
    }
    h2 {
      margin: 0;
    }
  `
})
export class MunicipalRedirectPage {
  protected readonly municipal = inject(MunicipalReportingService);
  protected readonly opened = signal(false);
}
