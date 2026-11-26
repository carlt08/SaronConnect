import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IMAGES } from '../../core/config/images.config';
import { AnnouncementService } from '../../core/services/announcement.service';
import { CaseService } from '../../core/services/case.service';
import { MunicipalReportingService } from '../../core/services/municipal-reporting.service';
import { ProjectService } from '../../core/services/project.service';
import { SettingsService } from '../../core/services/settings.service';
import { AnnouncementCardComponent } from '../../shared/components/announcement-card/announcement-card.component';
import { EmergencyNoticeComponent } from '../../shared/components/emergency-notice/emergency-notice.component';
import { IconComponent } from '../../shared/components/icon/icon.component';
import { ProjectCardComponent } from '../../shared/components/project-card/project-card.component';
import { SafeImageComponent } from '../../shared/components/safe-image/safe-image.component';
import { saronConfig } from '../../core/config/saron.config';

@Component({
  selector: 'app-home-page',
  imports: [RouterLink, IconComponent, SafeImageComponent, AnnouncementCardComponent, ProjectCardComponent, EmergencyNoticeComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './home.page.html',
  styleUrl: './home.page.scss'
})
export class HomePage {
  private readonly cases = inject(CaseService);
  private readonly projects = inject(ProjectService);
  private readonly announcements = inject(AnnouncementService);
  protected readonly municipal = inject(MunicipalReportingService);
  protected readonly councillor = inject(SettingsService).councillor;
  protected readonly images = IMAGES;
  protected readonly demoMode = saronConfig.demoMode;

  protected readonly latestNotices = computed(() => this.announcements.active().slice(0, 3));
  protected readonly highlightProjects = computed(() =>
    this.projects.all().filter((p) => p.status === 'in-progress' || p.status === 'delayed' || p.status === 'approved').slice(0, 3)
  );

  protected readonly stats = computed(() => {
    const counts = this.cases.publicStats();
    const suffix = saronConfig.demoMode ? ' (demo)' : '';
    return [
      { value: counts.received, label: `Requests received${suffix}`, icon: 'clipboard' },
      { value: counts.resolved, label: `Requests resolved${suffix}`, icon: 'check-circle' },
      { value: this.projects.activeCount(), label: `Active projects${suffix}`, icon: 'tool' },
      { value: this.announcements.active().length, label: `Current notices${suffix}`, icon: 'megaphone' }
    ];
  });

  protected readonly quickActions = [
    { title: 'Report a Problem', text: 'Report a service issue to the municipality or ask your councillor to help.', icon: 'alert-circle', link: '/report', tone: 'danger' },
    { title: 'Track a Request', text: 'Check progress using your SaronConnect reference number.', icon: 'search', link: '/track', tone: 'info' },
    { title: 'Development Projects', text: 'See what is being planned and built in and around Saron.', icon: 'tool', link: '/development', tone: 'success' },
    { title: 'Community Notices', text: 'Meetings, service interruptions, events and local news.', icon: 'megaphone', link: '/news', tone: 'warning' }
  ];
}
