import { Injectable, computed, inject } from '@angular/core';
import { saronConfig } from '../config/saron.config';
import { SettingsService } from './settings.service';

/**
 * Handles the hand-off to the municipality's official reporting platform.
 * This is intentionally separate from case management: it never creates a SaronConnect case
 * and never claims that a municipal ticket exists.
 */
@Injectable({ providedIn: 'root' })
export class MunicipalReportingService {
  private readonly settings = inject(SettingsService);

  readonly reportingUrl = this.settings.municipalReportingUrl;
  readonly assistanceEnabled = this.settings.assistanceEnabled;
  readonly municipalityName = saronConfig.municipalityName;
  readonly emergencyNumber = saronConfig.emergencyNumber;
  readonly emergencyTel = saronConfig.emergencyTel;
  readonly municipalWebsite = saronConfig.municipalWebsite;
  readonly hasValidUrl = computed(() => /^https:\/\//i.test(this.reportingUrl()));
}
