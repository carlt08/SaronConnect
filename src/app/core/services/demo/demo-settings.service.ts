import { Injectable, inject } from '@angular/core';
import { Observable, of } from 'rxjs';
import { AppSettings, Councillor } from '../../models';
import { DemoDataService } from '../demo-data.service';
import { SettingsService } from '../settings.service';

@Injectable()
export class DemoSettingsService extends SettingsService {
  private readonly data = inject(DemoDataService);

  readonly councillor = this.data.councillor.value;
  readonly settings = this.data.settings.value;

  load(): Observable<unknown> {
    return of(true);
  }

  saveCouncillor(councillor: Councillor): void {
    this.data.councillor.set(councillor);
  }

  saveSettings(settings: AppSettings): void {
    this.data.settings.set(settings);
  }
}
