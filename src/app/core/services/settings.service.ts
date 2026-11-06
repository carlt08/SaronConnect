import { Injectable, computed, inject } from '@angular/core';
import { AppSettings, Councillor } from '../models';
import { DemoDataService } from './demo-data.service';

/** Councillor profile and runtime settings. Swap for an HTTP-backed implementation later. */
@Injectable({ providedIn: 'root' })
export class SettingsService {
  private readonly data = inject(DemoDataService);

  readonly councillor = this.data.councillor.value;
  readonly settings = this.data.settings.value;
  readonly assistanceEnabled = computed(() => this.data.settings.value().councillorAssistanceEnabled);
  readonly municipalReportingUrl = computed(() => this.data.settings.value().municipalReportingUrl);

  saveCouncillor(councillor: Councillor): void {
    this.data.councillor.set(councillor);
  }

  saveSettings(settings: AppSettings): void {
    this.data.settings.set(settings);
  }
}
