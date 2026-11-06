import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { saronConfig } from '../../core/config/saron.config';
import { MunicipalReportingService } from '../../core/services/municipal-reporting.service';
import { SettingsService } from '../../core/services/settings.service';
import { EmergencyNoticeComponent } from '../../shared/components/emergency-notice/emergency-notice.component';
import { IconComponent } from '../../shared/components/icon/icon.component';
import { PageHeaderComponent } from '../../shared/components/page-header/page-header.component';

@Component({
  selector: 'app-assistance-unavailable-page',
  imports: [RouterLink, PageHeaderComponent, IconComponent, EmergencyNoticeComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-header eyebrow="Report an Issue" title="Councillor assistance is currently unavailable" subtitle="We cannot accept councillor assistance requests right now, so nobody would receive them." />

    <section class="section">
      <div class="container narrow stack">
        @if (municipal.assistanceEnabled()) {
          <div class="alert alert--success" role="status">
            <app-icon name="check-circle" />
            <div>Good news: councillor assistance is available again. <a routerLink="/report/councillor">Continue to the request form</a>.</div>
          </div>
        } @else {
          <div class="alert alert--warning" role="alert">
            <app-icon name="alert-triangle" />
            <div>The ward office has paused councillor assistance requests in SaronConnect. No request submitted here would be received.</div>
          </div>
        }

        <app-emergency-notice [compact]="true" />

        <div class="card card--pad stack">
          <h2>What you can do instead</h2>
          <p>
            For eligible non-emergency matters you can report directly to {{ municipal.municipalityName }} through its official SeeClickFix platform.
          </p>
          <a routerLink="/report/municipality" class="btn btn--primary btn--lg">Continue to SeeClickFix <app-icon name="arrow-right" /></a>
        </div>

        <div class="card card--pad">
          <h2>Other queries: contact details</h2>
          <dl class="facts">
            <div><dt>Municipal emergency line</dt><dd><a [href]="municipal.emergencyTel">{{ municipal.emergencyNumber }}</a></dd></div>
            <div><dt>Municipal website</dt><dd><a [href]="municipal.municipalWebsite" target="_blank" rel="noopener noreferrer">{{ municipal.municipalWebsite }}</a></dd></div>
            <div><dt>Ward office</dt><dd>{{ councillor().email }}</dd></div>
            <div><dt>General municipal enquiries</dt><dd>{{ toBeConfirmed }}</dd></div>
          </dl>
        </div>
      </div>
    </section>
  `,
  styles: `
    .narrow {
      max-width: 44rem;
    }
    h2 {
      margin: 0;
    }
    dl > div {
      margin-bottom: 0.5rem;
    }
  `
})
export class AssistanceUnavailablePage {
  protected readonly municipal = inject(MunicipalReportingService);
  protected readonly councillor = inject(SettingsService).councillor;
  protected readonly toBeConfirmed = saronConfig.toBeConfirmed;
}
