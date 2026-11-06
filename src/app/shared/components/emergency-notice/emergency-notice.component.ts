import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { MunicipalReportingService } from '../../../core/services/municipal-reporting.service';
import { IconComponent } from '../icon/icon.component';

@Component({
  selector: 'app-emergency-notice',
  imports: [IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="alert alert--danger emergency" role="note">
      <app-icon name="alert-triangle" size="1.5rem" />
      <div>
        <strong>Is this an emergency?</strong>
        <p>
          Do not use SaronConnect or the online reporting form for emergencies. Call the municipal emergency line:
          <a class="emergency__tel" [href]="municipal.emergencyTel">{{ municipal.emergencyNumber }}</a>
        </p>
        @if (!compact()) {
          <p class="emergency__small">If there is immediate danger to life, contact the relevant emergency services right away.</p>
        }
      </div>
    </div>
  `,
  styles: `
    .emergency {
      align-items: flex-start;
    }
    p {
      margin: 0.2rem 0 0;
    }
    .emergency__tel {
      font-weight: 800;
      font-size: 1.15rem;
      white-space: nowrap;
      color: inherit;
    }
    .emergency__small {
      font-size: 0.9rem;
    }
  `
})
export class EmergencyNoticeComponent {
  protected readonly municipal = inject(MunicipalReportingService);
  readonly compact = input(false);
}
