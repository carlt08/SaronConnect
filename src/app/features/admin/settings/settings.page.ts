import { Component, Injector, effect, inject, untracked } from '@angular/core';
import { AbstractControl, FormGroup, NonNullableFormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { saronConfig } from '../../../core/config/saron.config';
import { ConfirmService } from '../../../core/services/confirm.service';
import { DemoDataService } from '../../../core/services/demo-data.service';
import { SettingsService } from '../../../core/services/settings.service';
import { ToastService } from '../../../core/services/toast.service';
import { IconComponent } from '../../../shared/components/icon/icon.component';

function httpsUrl(control: AbstractControl): ValidationErrors | null {
  const value = String(control.value ?? '').trim();
  try {
    return new URL(value).protocol === 'https:' ? null : { httpsUrl: true };
  } catch {
    return { httpsUrl: true };
  }
}

@Component({
  selector: 'app-settings-page',
  imports: [ReactiveFormsModule, IconComponent],
  templateUrl: './settings.page.html',
  styleUrl: './settings.page.scss'
})
export class SettingsPage {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly settings = inject(SettingsService);
  // Resolved only when needed, so API mode never creates the browser-storage demo data.
  private readonly injector = inject(Injector);
  private readonly confirm = inject(ConfirmService);
  private readonly toast = inject(ToastService);

  protected readonly demoMode = saronConfig.demoMode;
  protected readonly assistanceEnabled = this.settings.assistanceEnabled;

  protected readonly profile = this.fb.group({
    fullName: ['', [Validators.required, Validators.maxLength(80)]],
    title: ['', [Validators.required, Validators.maxLength(100)]],
    ward: ['', [Validators.required, Validators.maxLength(80)]],
    email: ['', [Validators.required, Validators.email]],
    phone: ['', [Validators.required, Validators.maxLength(40)]],
    officeAddress: ['', Validators.maxLength(200)],
    officeHours: ['', Validators.maxLength(120)]
  });

  protected readonly reporting = this.fb.group({
    municipalReportingUrl: ['', [Validators.required, httpsUrl]]
  });

  protected readonly notifications = this.fb.group({
    newCase: [true],
    overdueFollowUp: [true],
    weeklySummary: [false]
  });

  constructor() {
    effect(() => {
      const c = this.settings.councillor();
      const s = this.settings.settings();
      untracked(() => {
        this.profile.reset({
          fullName: c.fullName,
          title: c.title,
          ward: c.ward,
          email: c.email,
          phone: c.phone,
          officeAddress: c.officeAddress,
          officeHours: c.officeHours
        });
        this.notifications.reset(c.notifications);
        this.reporting.reset({ municipalReportingUrl: s.municipalReportingUrl });
      });
    });
  }

  protected invalid(group: 'profile' | 'reporting', name: string): boolean {
    const c = (this[group] as FormGroup).get(name);
    return !!c && c.invalid && c.touched;
  }

  protected saveProfile(): void {
    this.profile.markAllAsTouched();
    if (this.profile.invalid) return;
    this.settings.saveCouncillor({ ...this.settings.councillor(), ...this.profile.getRawValue() });
    this.toast.success('Profile saved.');
  }

  protected saveNotifications(): void {
    this.settings.saveCouncillor({ ...this.settings.councillor(), notifications: this.notifications.getRawValue() });
    this.toast.success('Notification preferences saved.');
  }

  protected saveReportingUrl(): void {
    this.reporting.markAllAsTouched();
    if (this.reporting.invalid) return;
    this.settings.saveSettings({ ...this.settings.settings(), municipalReportingUrl: this.reporting.controls.municipalReportingUrl.value.trim() });
    this.toast.success('Municipal reporting URL saved.');
  }

  protected async toggleAssistance(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const enabled = input.checked;
    if (!enabled) {
      const ok = await this.confirm.ask({
        title: 'Turn off councillor assistance?',
        message: 'Residents will no longer be able to submit councillor assistance requests. They will be directed to the official municipal SeeClickFix option instead.',
        confirmLabel: 'Turn off',
        danger: true
      });
      if (!ok) {
        input.checked = true;
        return;
      }
    }
    this.settings.saveSettings({ ...this.settings.settings(), councillorAssistanceEnabled: enabled });
    this.toast.success(enabled ? 'Councillor assistance is now available to residents.' : 'Councillor assistance is turned off.');
  }

  protected async resetDemo(): Promise<void> {
    const ok = await this.confirm.ask({
      title: 'Reset all demo data?',
      message: 'Cases, projects, announcements, notifications and settings return to the original sample data. Anything you added will be lost.',
      confirmLabel: 'Reset demo data',
      danger: true
    });
    if (ok) {
      this.injector.get(DemoDataService).reset();
      this.toast.success('Demo data has been reset.');
    }
  }
}
