import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { saronConfig } from '../../core/config/saron.config';
import { IconComponent } from '../../shared/components/icon/icon.component';
import { PageHeaderComponent } from '../../shared/components/page-header/page-header.component';

@Component({
  selector: 'app-privacy-page',
  imports: [RouterLink, PageHeaderComponent, IconComponent],
  template: `
    <app-page-header eyebrow="Privacy" title="Privacy notice" subtitle="How SaronConnect treats your personal information." />

    <section class="section">
      <div class="container narrow stack">
        <div class="alert alert--warning" role="note">
          <app-icon name="alert-triangle" />
          <div>
              <strong>{{ demoMode ? 'Demonstration notice.' : 'Draft notice.' }}</strong> This text describes the intended design for a production service, guided by POPIA principles. It must be reviewed by the responsible party's
              information officer before real residents' information is collected.{{ demoMode ? ' In this demonstration, data is stored only in your browser.' : '' }}
          </div>
        </div>

        <article class="card card--pad stack">
          <section>
            <h2>What we collect</h2>
            <p>
              When you request councillor assistance we ask only for what is needed to follow up: your name, a contact number, an optional email address, your preferred contact method,
              the issue details, the location and optional photos.
            </p>
          </section>
          <section>
            <h2>Why we collect it</h2>
              <p>To help the ward councillor's office review, follow up on and update you about your request. If you choose email or WhatsApp as your preferred contact method, updates on your request are sent that way. We do not use your details for marketing.</p>
          </section>
          <section>
            <h2>Who can see it</h2>
            <p>
              Only authorised ward office staff can see your contact details and internal notes. The public tracking page shows only the issue, its status and public updates. It never shows your name,
              phone number, email address or internal notes.
            </p>
          </section>
          <section>
            <h2>Consent</h2>
            <p>We ask for your clear consent before you submit a request. You can ask the ward office to correct or delete your information.</p>
          </section>
          <section>
            <h2>Please do not share sensitive information</h2>
            <p>
              Do not use the form for confidential or sensitive complaints, or to report emergencies. Avoid photographs of people, children or private property.
            </p>
          </section>
          <section>
            <h2>Reports to the municipality</h2>
            <p>
              If you report directly through the municipality's SeeClickFix platform, you share your information with the municipality, not SaronConnect. Their privacy terms apply.
            </p>
          </section>
          <section>
            @if (demoMode) {
              <h2>Where demonstration data is stored</h2>
              <p>
                In this demonstration, all records are stored in your own browser's local storage. They are not sent to any server and are <strong>not a production-secure record system</strong>.
                Anyone with access to this browser could view them.
              </p>
            } @else {
              <h2>Where your information is stored</h2>
              <p>
                Requests are stored on the SaronConnect server. Access is limited to signed-in ward office staff, and access to resident details is recorded in an audit log.
                Photos are stored separately from the website and are only shown to authorised staff.
              </p>
            }
          </section>
        </article>

        <p><a routerLink="/contact">Questions? Contact the ward office</a></p>
      </div>
    </section>
  `,
  styles: `
    .narrow {
      max-width: 46rem;
    }
    h2 {
      font-size: 1.2rem;
    }
    section p:last-child {
      margin-bottom: 0;
    }
  `
})
export class PrivacyPage {
  protected readonly demoMode = saronConfig.demoMode;
}
