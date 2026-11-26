import { Signal, computed } from '@angular/core';
import { Observable } from 'rxjs';
import { AppSettings, Councillor } from '../models';

/** Councillor profile and runtime settings. Implemented by DemoSettingsService and ApiSettingsService. */
export abstract class SettingsService {
  abstract readonly councillor: Signal<Councillor>;
  abstract readonly settings: Signal<AppSettings>;
  readonly assistanceEnabled = computed(() => this.settings().councillorAssistanceEnabled);
  readonly municipalReportingUrl = computed(() => this.settings().municipalReportingUrl);

  abstract load(): Observable<unknown>;
  abstract saveCouncillor(councillor: Councillor): void;
  abstract saveSettings(settings: AppSettings): void;
}
