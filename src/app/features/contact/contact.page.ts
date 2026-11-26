import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { saronConfig } from '../../core/config/saron.config';
import { MunicipalReportingService } from '../../core/services/municipal-reporting.service';
import { SettingsService } from '../../core/services/settings.service';
import { EmergencyNoticeComponent } from '../../shared/components/emergency-notice/emergency-notice.component';
import { IconComponent } from '../../shared/components/icon/icon.component';
import { PageHeaderComponent } from '../../shared/components/page-header/page-header.component';

@Component({
  selector: 'app-contact-page',
  imports: [RouterLink, PageHeaderComponent, IconComponent, EmergencyNoticeComponent],
  template: `
    <app-page-header
      eyebrow="Contact"
      title="Get in touch"
      subtitle="Reach the ward office or the municipality. For service problems, the Report an Issue page is the quickest route."
    >
      <a routerLink="/report" class="btn btn--primary"><app-icon name="alert-circle" /> Report an Issue</a>
    </app-page-header>

    <section class="section">
      <div class="container stack">
        <app-emergency-notice />

        <div class="grid grid--2">
          <article class="card card--pad">
            <h2 class="card__title"><span class="kpi__icon"><app-icon name="user" /></span> Ward office</h2>
              @if (demoMode) {
                <p class="small muted">Demonstration details. The councillor can update these in Settings.</p>
              }
            <dl class="facts">
              <div><dt>Ward councillor</dt><dd>{{ councillor().fullName }}</dd></div>
              <div><dt>Ward</dt><dd>{{ councillor().ward }}</dd></div>
              <div><dt>Email</dt><dd>{{ councillor().email }}</dd></div>
              <div><dt>Telephone</dt><dd>{{ councillor().phone }}</dd></div>
              <div><dt>Office address</dt><dd>{{ councillor().officeAddress }}</dd></div>
              <div><dt>Office hours</dt><dd>{{ councillor().officeHours }}</dd></div>
            </dl>
          </article>

          <article class="card card--pad">
            <h2 class="card__title"><span class="kpi__icon kpi__icon--info"><app-icon name="building" /></span> {{ municipal.municipalityName }}</h2>
            <dl class="facts">
              <div><dt>Emergency line</dt><dd><a [href]="municipal.emergencyTel">{{ municipal.emergencyNumber }}</a></dd></div>
              <div><dt>Website</dt><dd><a [href]="municipal.municipalWebsite" target="_blank" rel="noopener noreferrer">{{ municipal.municipalWebsite }}</a></dd></div>
              <div><dt>General enquiries</dt><dd>{{ toBeConfirmed }}</dd></div>
            </dl>
            <p class="small muted">SaronConnect is an independent community platform and is not the official municipal website.</p>
          </article>
        </div>
      </div>
    </section>
  `
})
export class ContactPage {
  protected readonly demoMode = saronConfig.demoMode;
  protected readonly municipal = inject(MunicipalReportingService);
  protected readonly councillor = inject(SettingsService).councillor;
  protected readonly toBeConfirmed = saronConfig.toBeConfirmed;
}
