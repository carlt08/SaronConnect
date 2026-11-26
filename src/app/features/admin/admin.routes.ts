import { Routes } from '@angular/router';
import { adminGuard, loadAnnouncements, loadCase, loadCases, loadDashboard, loadProjects, loadStaffData } from '../../core/guards/guards';
import { AdminShellComponent } from '../../layout/admin-shell/admin-shell.component';

// The resolvers load data from the API before each page opens (they complete immediately in demo mode).
export const ADMIN_ROUTES: Routes = [
  { path: 'login', title: 'Sign in | SaronConnect', loadComponent: () => import('./login/login.page').then((m) => m.LoginPage) },
  {
    path: '',
    component: AdminShellComponent,
    canActivate: [adminGuard],
    resolve: { staffData: loadStaffData },
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
      { path: 'dashboard', title: 'Dashboard | SaronConnect Admin', resolve: { data: loadDashboard }, loadComponent: () => import('./dashboard/dashboard.page').then((m) => m.DashboardPage) },
      { path: 'cases', title: 'Cases | SaronConnect Admin', resolve: { data: loadCases }, loadComponent: () => import('./cases/cases-list.page').then((m) => m.CasesListPage) },
      { path: 'cases/:id', title: 'Case | SaronConnect Admin', resolve: { data: loadCase }, loadComponent: () => import('./cases/case-detail.page').then((m) => m.CaseDetailPage) },
      { path: 'projects', title: 'Projects | SaronConnect Admin', resolve: { data: loadProjects }, loadComponent: () => import('./projects/projects-list.page').then((m) => m.ProjectsListPage) },
      { path: 'projects/new', title: 'New project | SaronConnect Admin', loadComponent: () => import('./projects/project-form.page').then((m) => m.ProjectFormPage) },
      { path: 'projects/:id', title: 'Edit project | SaronConnect Admin', resolve: { data: loadProjects }, loadComponent: () => import('./projects/project-form.page').then((m) => m.ProjectFormPage) },
      { path: 'announcements', title: 'Announcements | SaronConnect Admin', resolve: { data: loadAnnouncements }, loadComponent: () => import('./announcements/announcements-list.page').then((m) => m.AnnouncementsListPage) },
      { path: 'announcements/new', title: 'New announcement | SaronConnect Admin', loadComponent: () => import('./announcements/announcement-form.page').then((m) => m.AnnouncementFormPage) },
      { path: 'announcements/:id', title: 'Edit announcement | SaronConnect Admin', loadComponent: () => import('./announcements/announcement-form.page').then((m) => m.AnnouncementFormPage) },
      { path: 'reports', title: 'Reports | SaronConnect Admin', resolve: { data: loadDashboard }, loadComponent: () => import('./reports/reports.page').then((m) => m.ReportsPage) },
      { path: 'settings', title: 'Settings | SaronConnect Admin', loadComponent: () => import('./settings/settings.page').then((m) => m.SettingsPage) },
      { path: '**', redirectTo: 'dashboard' }
    ]
  }
];
