import { ChangeDetectionStrategy, Component, HostListener, Injector, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { saronConfig } from '../../core/config/saron.config';
import { ConfirmService } from '../../core/services/confirm.service';
import { DemoDataService } from '../../core/services/demo-data.service';
import { MunicipalReportingService } from '../../core/services/municipal-reporting.service';
import { SettingsService } from '../../core/services/settings.service';
import { ToastService } from '../../core/services/toast.service';
import { IconComponent } from '../../shared/components/icon/icon.component';
import { LogoComponent } from '../../shared/components/logo/logo.component';

interface NavItem {
  label: string;
  path: string;
}

@Component({
  selector: 'app-public-shell',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, IconComponent, LogoComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './public-shell.component.html',
  styleUrl: './public-shell.component.scss'
})
export class PublicShellComponent {
  private readonly router = inject(Router);
  private readonly confirm = inject(ConfirmService);
  private readonly toast = inject(ToastService);
  // Resolved only when needed, so API mode never creates the browser-storage demo data.
  private readonly injector = inject(Injector);
  protected readonly municipal = inject(MunicipalReportingService);
  protected readonly councillor = inject(SettingsService).councillor;

  protected readonly menuOpen = signal(false);
  protected readonly year = new Date().getFullYear();
  protected readonly demoMode = saronConfig.demoMode;
  protected readonly toBeConfirmed = saronConfig.toBeConfirmed;

  protected readonly nav: NavItem[] = [
    { label: 'Home', path: '/' },
    { label: 'Discover Saron', path: '/discover' },
    { label: 'Community', path: '/community' },
    { label: 'Municipal Services', path: '/municipal-services' },
    { label: 'Development', path: '/development' },
    { label: 'News & Notices', path: '/news' },
    { label: 'Contact', path: '/contact' }
  ];

  constructor() {
    this.router.events
      .pipe(
        filter((e) => e instanceof NavigationEnd),
        takeUntilDestroyed()
      )
      .subscribe(() => this.menuOpen.set(false));
  }

  @HostListener('document:keydown.escape')
  protected closeMenu(): void {
    this.menuOpen.set(false);
  }

  protected toggleMenu(): void {
    this.menuOpen.update((open) => !open);
  }

  protected async resetDemo(): Promise<void> {
    const ok = await this.confirm.ask({
      title: 'Reset demonstration data?',
      message: 'All demo records, including requests you submitted in this browser, will be restored to the original sample data.',
      confirmLabel: 'Reset demo data',
      danger: true
    });
    if (ok) {
      this.injector.get(DemoDataService).reset();
      this.toast.success('Demo data has been reset.');
    }
  }
}
