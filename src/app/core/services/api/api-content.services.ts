import { HttpClient } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { Observable, concatMap, from, last, map, of, switchMap, tap } from 'rxjs';
import { appModeConfig } from '../../config/app-mode.config';
import { Announcement, AnnouncementInput, Project, ProjectInput, ProjectMilestone } from '../../models';
import { AnnouncementService } from '../announcement.service';
import { ProjectService } from '../project.service';
import { ToastService } from '../toast.service';
import { AnnouncementDto, PagedResult, ProjectDto, loadOrToast, mapAnnouncement, mapProject, toastOnError } from './api-support';

const PAGE_SIZE = 200;

function upsertById<T extends { id: string }>(list: T[], item: T): T[] {
  return list.some((x) => x.id === item.id) ? list.map((x) => (x.id === item.id ? item : x)) : [item, ...list];
}

/** API mode projects. Projects are public, so the list loads as soon as the service is first used. */
@Injectable()
export class ApiProjectService extends ProjectService {
  private readonly http = inject(HttpClient);
  private readonly toast = inject(ToastService);
  private readonly url = `${appModeConfig.apiBaseUrl}/projects`;
  private readonly items = signal<Project[]>([]);

  readonly all = this.items.asReadonly();

  constructor() {
    super();
    this.load().subscribe();
  }

  load(): Observable<unknown> {
    return this.http.get<PagedResult<ProjectDto>>(this.url, { params: { pageSize: PAGE_SIZE } }).pipe(
      tap((result) => this.items.set(result.items.map(mapProject))),
      loadOrToast(this.toast)
    );
  }

  create(input: ProjectInput, milestones: Omit<ProjectMilestone, 'id'>[] = []): Observable<Project> {
    return this.http.post<ProjectDto>(this.url, input).pipe(
      switchMap((created) =>
        milestones.length === 0
          ? of(created)
          : from(milestones).pipe(
              concatMap((m) => this.http.post<ProjectDto>(`${this.url}/${created.id}/milestones`, { title: m.title, targetDate: m.targetDate })),
              last()
            )
      ),
      map(mapProject),
      tap((project) => this.items.update((list) => upsertById(list, project))),
      toastOnError(this.toast)
    );
  }

  update(id: string, input: Partial<ProjectInput>): void {
    const current = this.getById(id);
    if (!current) return;
    const { title, description, location, category, status, progress, startDate, expectedCompletion, imageUrl } = { ...current, ...input };
    this.save(this.http.put<ProjectDto>(`${this.url}/${id}`, { title, description, location, category, status, progress, startDate, expectedCompletion, imageUrl }));
  }

  delete(id: string): void {
    this.http
      .delete(`${this.url}/${id}`)
      .pipe(toastOnError(this.toast))
      .subscribe(() => this.items.update((list) => list.filter((p) => p.id !== id)));
  }

  addMilestone(id: string, title: string, targetDate: string): void {
    this.save(this.http.post<ProjectDto>(`${this.url}/${id}/milestones`, { title: title.trim(), targetDate }));
  }

  toggleMilestone(id: string, milestoneId: string): void {
    const milestone = this.getById(id)?.milestones.find((m) => m.id === milestoneId);
    if (!milestone) return;
    this.save(this.http.patch<ProjectDto>(`${this.url}/${id}/milestones/${milestoneId}`, { status: milestone.completed ? 'planned' : 'completed' }));
  }

  removeMilestone(id: string, milestoneId: string): void {
    this.save(this.http.delete<ProjectDto>(`${this.url}/${id}/milestones/${milestoneId}`));
  }

  addPublicUpdate(id: string, message: string): void {
    this.save(this.http.post<ProjectDto>(`${this.url}/${id}/updates`, { message: message.trim() }));
  }

  private save(request: Observable<ProjectDto>): void {
    request.pipe(map(mapProject), toastOnError(this.toast)).subscribe((project) => this.items.update((list) => upsertById(list, project)));
  }
}

/**
 * API mode announcements. Residents receive only published, current notices from the server;
 * load() (used by the admin pages) also fetches drafts and expired notices.
 */
@Injectable()
export class ApiAnnouncementService extends AnnouncementService {
  private readonly http = inject(HttpClient);
  private readonly toast = inject(ToastService);
  private readonly url = `${appModeConfig.apiBaseUrl}/announcements`;

  protected readonly items = signal<Announcement[]>([]);

  constructor() {
    super();
    this.fetch(false).subscribe();
  }

  load(): Observable<unknown> {
    return this.fetch(true);
  }

  create(input: AnnouncementInput, publish: boolean): Observable<Announcement> {
    return this.http.post<AnnouncementDto>(this.url, this.toRequest(input, publish)).pipe(
      map(mapAnnouncement),
      tap((created) => this.items.update((list) => upsertById(list, created))),
      toastOnError(this.toast)
    );
  }

  update(id: string, input: Partial<AnnouncementInput>): void {
    const current = this.getById(id);
    if (!current) return;
    this.save(this.http.put<AnnouncementDto>(`${this.url}/${id}`, this.toRequest({ ...current, ...input }, current.published)));
  }

  setPublished(id: string, published: boolean): void {
    this.save(this.http.patch<AnnouncementDto>(`${this.url}/${id}/publish`, { published }));
  }

  delete(id: string): void {
    this.http
      .delete(`${this.url}/${id}`)
      .pipe(toastOnError(this.toast))
      .subscribe(() => this.items.update((list) => list.filter((a) => a.id !== id)));
  }

  private fetch(includeUnpublished: boolean): Observable<unknown> {
    return this.http
      .get<PagedResult<AnnouncementDto>>(this.url, { params: { pageSize: PAGE_SIZE, includeUnpublished } })
      .pipe(
        tap((result) => this.items.set(result.items.map(mapAnnouncement))),
        loadOrToast(this.toast)
      );
  }

  private toRequest(a: AnnouncementInput, publish: boolean) {
    return {
      title: a.title,
      category: a.category,
      priority: a.priority,
      summary: a.summary,
      body: a.body,
      expiresAt: a.expiresAt || null,
      imageUrl: a.imageUrl || null,
      publish
    };
  }

  private save(request: Observable<AnnouncementDto>): void {
    request.pipe(map(mapAnnouncement), toastOnError(this.toast)).subscribe((a) => this.items.update((list) => upsertById(list, a)));
  }
}
