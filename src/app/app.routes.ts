import { Routes } from '@angular/router';
import { assistanceGuard } from './core/guards/guards';
import { PublicShellComponent } from './layout/public-shell/public-shell.component';

export const routes: Routes = [
  { path: 'admin', loadChildren: () => import('./features/admin/admin.routes').then((m) => m.ADMIN_ROUTES) },
  {
    path: '',
    component: PublicShellComponent,
    children: [
      { path: '', pathMatch: 'full', title: 'SaronConnect | Your town. Your community. Your connection.', loadComponent: () => import('./features/home/home.page').then((m) => m.HomePage) },
      { path: 'discover', title: 'Discover Saron | SaronConnect', loadComponent: () => import('./features/discover/discover.page').then((m) => m.DiscoverPage) },
      { path: 'community', title: 'Community | SaronConnect', loadComponent: () => import('./features/community/community.page').then((m) => m.CommunityPage) },
      { path: 'municipal-services', title: 'Municipal Services | SaronConnect', loadComponent: () => import('./features/municipal-services/municipal-services.page').then((m) => m.MunicipalServicesPage) },
      { path: 'report', title: 'Report an Issue | SaronConnect', loadComponent: () => import('./features/reporting/report-choice.page').then((m) => m.ReportChoicePage) },
      { path: 'report/municipality', title: 'Report to the Municipality | SaronConnect', loadComponent: () => import('./features/reporting/municipal-redirect.page').then((m) => m.MunicipalRedirectPage) },
      { path: 'report/unavailable', title: 'Councillor assistance unavailable | SaronConnect', loadComponent: () => import('./features/reporting/assistance-unavailable.page').then((m) => m.AssistanceUnavailablePage) },
      {
        path: 'report/councillor',
        title: 'Request Councillor Assistance | SaronConnect',
        canActivate: [assistanceGuard],
        loadComponent: () => import('./features/reporting/councillor-form.page').then((m) => m.CouncillorFormPage)
      },
      { path: 'report/confirmation/:reference', title: 'Request submitted | SaronConnect', loadComponent: () => import('./features/reporting/report-confirmation.page').then((m) => m.ReportConfirmationPage) },
      { path: 'track', title: 'Track a Request | SaronConnect', loadComponent: () => import('./features/tracking/track.page').then((m) => m.TrackPage) },
      { path: 'track/:reference', title: 'Track a Request | SaronConnect', loadComponent: () => import('./features/tracking/track.page').then((m) => m.TrackPage) },
      { path: 'development', title: 'Development Projects | SaronConnect', loadComponent: () => import('./features/development/development.page').then((m) => m.DevelopmentPage) },
      { path: 'development/:id', title: 'Project | SaronConnect', loadComponent: () => import('./features/development/project-detail.page').then((m) => m.ProjectDetailPage) },
      { path: 'news', title: 'News & Notices | SaronConnect', loadComponent: () => import('./features/announcements/news.page').then((m) => m.NewsPage) },
      { path: 'news/:id', title: 'Notice | SaronConnect', loadComponent: () => import('./features/announcements/announcement-detail.page').then((m) => m.AnnouncementDetailPage) },
      { path: 'contact', title: 'Contact | SaronConnect', loadComponent: () => import('./features/contact/contact.page').then((m) => m.ContactPage) },
      { path: 'privacy', title: 'Privacy | SaronConnect', loadComponent: () => import('./features/privacy/privacy.page').then((m) => m.PrivacyPage) },
      { path: '**', title: 'Page not found | SaronConnect', loadComponent: () => import('./features/not-found/not-found.page').then((m) => m.NotFoundPage) }
    ]
  }
];
