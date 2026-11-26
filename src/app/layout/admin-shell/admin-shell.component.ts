import { ChangeDetectionStrategy, Component, HostListener, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { saronConfig } from '../../core/config/saron.config';
import { Notification } from '../../core/models';
import { AuthService } from '../../core/services/auth.service';
import { NotificationService } from '../../core/services/notification.service';
import { SettingsService } from '../../core/services/settings.service';
import { IconComponent } from '../../shared/components/icon/icon.component';
import { LogoComponent } from '../../shared/components/logo/logo.component';
import { RelativeTimePipe } from '../../shared/pipes/relative-time.pipe';

@Component({
  selector: 'app-admin-shell',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, ReactiveFormsModule, IconComponent, LogoComponent, RelativeTimePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './admin-shell.component.html',
  styleUrl: './admin-shell.component.scss'
})
export class AdminShellComponent {
  private readonly router = inject(Router);
  private readonly auth = inject(AuthService);
  protected readonly notifications = inject(NotificationService);
  protected readonly councillor = inject(SettingsService).councillor;
  protected readonly user = this.auth.user;
  protected readonly demoMode = saronConfig.demoMode;

  protected readonly drawerOpen = signal(false);
  protected readonly panel = signal<'none' | 'notifications' | 'profile'>('none');
  protected readonly search = new FormControl('', { nonNullable: true });

  protected readonly displayName = computed(() => this.user()?.fullName ?? this.councillor().fullName);

  protected readonly initials = computed(() =>
    this.displayName().replace(/^Cllr\.?\s*/i, '')
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0])
      .join('')
      .toUpperCase()
  );

  protected readonly nav = [
    { label: 'Dashboard', path: '/admin/dashboard', icon: 'grid' },
    { label: 'Cases', path: '/admin/cases', icon: 'clipboard' },
    { label: 'Projects', path: '/admin/projects', icon: 'tool' },
    { label: 'Announcements', path: '/admin/announcements', icon: 'megaphone' },
    { label: 'Reports', path: '/admin/reports', icon: 'bar-chart' },
    { label: 'Settings', path: '/admin/settings', icon: 'sliders' }
  ];

  constructor() {
    this.router.events
      .pipe(
        filter((e) => e instanceof NavigationEnd),
        takeUntilDestroyed()
      )
      .subscribe(() => {
        this.drawerOpen.set(false);
        this.panel.set('none');
      });
  }

  @HostListener('document:keydown.escape')
  protected closeAll(): void {
    this.drawerOpen.set(false);
    this.panel.set('none');
  }

  protected togglePanel(which: 'notifications' | 'profile'): void {
    this.panel.update((current) => (current === which ? 'none' : which));
  }

  protected runSearch(): void {
    const q = this.search.value.trim();
    void this.router.navigate(['/admin/cases'], { queryParams: q ? { q } : {} });
  }

  protected openNotification(n: Notification): void {
    this.notifications.markRead(n.id);
    if (n.link) {
      void this.router.navigateByUrl(n.link);
    }
    this.panel.set('none');
  }

  protected logout(): void {
    this.auth.logout().subscribe(() => void this.router.navigate(['/admin/login']));
  }
}
