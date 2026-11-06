import { Routes } from '@angular/router';
import { adminGuard } from '../../core/guards/guards';
import { AdminShellComponent } from '../../layout/admin-shell/admin-shell.component';

export const ADMIN_ROUTES: Routes = [
  { path: 'login', title: 'Demo login | SaronConnect', loadComponent: () => import('./login/login.page').then((m) => m.LoginPage) },
  {
    path: '',
    component: AdminShellComponent,
    canActivate: [adminGuard],
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
      { path: 'dashboard', title: 'Dashboard | SaronConnect Admin', loadComponent: () => import('./dashboard/dashboard.page').then((m) => m.DashboardPage) },
      { path: 'cases', title: 'Cases | SaronConnect Admin', loadComponent: () => import('./cases/cases-list.page').then((m) => m.CasesListPage) },
      { path: 'cases/:id', title: 'Case | SaronConnect Admin', loadComponent: () => import('./cases/case-detail.page').then((m) => m.CaseDetailPage) },
      { path: 'projects', title: 'Projects | SaronConnect Admin', loadComponent: () => import('./projects/projects-list.page').then((m) => m.ProjectsListPage) },
      { path: 'projects/new', title: 'New project | SaronConnect Admin', loadComponent: () => import('./projects/project-form.page').then((m) => m.ProjectFormPage) },
      { path: 'projects/:id', title: 'Edit project | SaronConnect Admin', loadComponent: () => import('./projects/project-form.page').then((m) => m.ProjectFormPage) },
      { path: 'announcements', title: 'Announcements | SaronConnect Admin', loadComponent: () => import('./announcements/announcements-list.page').then((m) => m.AnnouncementsListPage) },
      { path: 'announcements/new', title: 'New announcement | SaronConnect Admin', loadComponent: () => import('./announcements/announcement-form.page').then((m) => m.AnnouncementFormPage) },
      { path: 'announcements/:id', title: 'Edit announcement | SaronConnect Admin', loadComponent: () => import('./announcements/announcement-form.page').then((m) => m.AnnouncementFormPage) },
      { path: 'reports', title: 'Reports | SaronConnect Admin', loadComponent: () => import('./reports/reports.page').then((m) => m.ReportsPage) },
      { path: 'settings', title: 'Settings | SaronConnect Admin', loadComponent: () => import('./settings/settings.page').then((m) => m.SettingsPage) },
      { path: '**', redirectTo: 'dashboard' }
    ]
  }
];
