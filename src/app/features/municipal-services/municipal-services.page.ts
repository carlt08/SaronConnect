import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CASE_CATEGORIES } from '../../core/config/labels.config';
import { MunicipalReportingService } from '../../core/services/municipal-reporting.service';
import { EmergencyNoticeComponent } from '../../shared/components/emergency-notice/emergency-notice.component';
import { IconComponent } from '../../shared/components/icon/icon.component';
import { PageHeaderComponent } from '../../shared/components/page-header/page-header.component';
import { saronConfig } from '../../core/config/saron.config';

@Component({
  selector: 'app-municipal-services-page',
  imports: [RouterLink, PageHeaderComponent, IconComponent, EmergencyNoticeComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-header
      eyebrow="Municipal Services"
      title="Get a service issue seen and followed up"
      subtitle="Report service delivery problems and understand who does what. SaronConnect is a community platform. Official service requests are handled by the municipality."
    >
      <a routerLink="/report" class="btn btn--primary"><app-icon name="alert-circle" /> Report an Issue</a>
    </app-page-header>

    <section class="section">
      <div class="container stack">
        <app-emergency-notice />

        <div class="section__head">
          <p class="eyebrow">Two ways to report</p>
          <h2>Choose the route that suits you</h2>
        </div>
        <div class="grid grid--2">
          <article class="card card--pad">
            <h3 class="card__title"><span class="kpi__icon kpi__icon--info"><app-icon name="external-link" /></span> Report directly to the municipality</h3>
            <p class="muted">
              Submit your issue through the municipality's official SeeClickFix platform. You complete the process on their website and receive any ticket details from them.
              SaronConnect does not create a case for this route.
            </p>
            <a routerLink="/report/municipality" class="btn btn--secondary">Learn more</a>
          </article>
          <article class="card card--pad">
            <h3 class="card__title"><span class="kpi__icon"><app-icon name="users" /></span> Ask the councillor to help</h3>
            <p class="muted">
              Submit a request to SaronConnect and the ward councillor's office can help follow up. You get a SaronConnect reference to track progress. It does not automatically create an official municipal service ticket.
            </p>
            <a routerLink="/report/councillor" class="btn btn--secondary">Request assistance</a>
          </article>
        </div>
      </div>
    </section>

    <section class="section section--white">
      <div class="container">
        <div class="section__head">
          <p class="eyebrow">What you can report</p>
          <h2>Common service areas</h2>
        </div>
        <div class="grid grid--auto">
          @for (c of categories; track c.value) {
            <div class="card card--pad cat">
              <span class="kpi__icon"><app-icon [name]="c.icon" /></span>
              <div>
                <strong>{{ c.label }}</strong>
                <p class="small muted">{{ c.hint }}</p>
              </div>
            </div>
          }
        </div>
      </div>
    </section>

    <section class="section">
      <div class="container grid grid--2">
        <div class="card card--pad">
          <h3 class="card__title"><app-icon name="phone" /> Municipal contact details</h3>
          <dl class="facts">
            <div><dt>Emergencies</dt><dd><a [href]="municipal.emergencyTel">{{ municipal.emergencyNumber }}</a></dd></div>
            <div><dt>Website</dt><dd><a [href]="municipal.municipalWebsite" target="_blank" rel="noopener noreferrer">{{ municipal.municipalWebsite }}</a></dd></div>
            <div><dt>General enquiries</dt><dd>{{ toBeConfirmed }}</dd></div>
          </dl>
        </div>
        <div class="card card--pad">
          <h3 class="card__title"><app-icon name="search" /> Already reported?</h3>
          <p class="muted">If you asked for councillor assistance through SaronConnect, check progress with your reference number.</p>
          <a routerLink="/track" class="btn btn--primary">Track a Request</a>
        </div>
      </div>
    </section>
  `,
  styles: `
    .cat {
      display: flex;
      gap: 0.9rem;
      align-items: flex-start;
    }
    .cat p {
      margin: 0.1rem 0 0;
    }
    dl > div {
      margin-bottom: 0.25rem;
    }
  `
})
export class MunicipalServicesPage {
  protected readonly municipal = inject(MunicipalReportingService);
  protected readonly categories = CASE_CATEGORIES;
  protected readonly toBeConfirmed = saronConfig.toBeConfirmed;
}
