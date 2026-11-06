import { Injectable, computed, inject } from '@angular/core';
import { Project, ProjectInput, ProjectMilestone } from '../models';
import { newId } from '../../shared/utilities/ids';
import { DemoDataService } from './demo-data.service';

@Injectable({ providedIn: 'root' })
export class ProjectService {
  private readonly data = inject(DemoDataService);

  readonly all = this.data.projects.value;
  readonly activeCount = computed(() => this.all().filter((p) => p.status === 'in-progress' || p.status === 'delayed').length);

  getById(id: string): Project | undefined {
    return this.all().find((p) => p.id === id);
  }

  create(input: ProjectInput, milestones: Omit<ProjectMilestone, 'id'>[] = []): Project {
    const project: Project = {
      ...input,
      id: newId('proj'),
      updatedAt: new Date().toISOString(),
      milestones: milestones.map((m) => ({ ...m, id: newId('ms') })),
      updates: [],
      isDemo: false
    };
    this.data.projects.update((list) => [project, ...list]);
    return project;
  }

  update(id: string, input: Partial<ProjectInput>): void {
    this.mutate(id, (p) => ({ ...p, ...input, updatedAt: new Date().toISOString() }));
  }

  delete(id: string): void {
    this.data.projects.update((list) => list.filter((p) => p.id !== id));
  }

  addMilestone(id: string, title: string, targetDate: string): void {
    this.mutate(id, (p) => ({
      ...p,
      updatedAt: new Date().toISOString(),
      milestones: [...p.milestones, { id: newId('ms'), title: title.trim(), targetDate, completed: false }]
    }));
  }

  toggleMilestone(id: string, milestoneId: string): void {
    this.mutate(id, (p) => ({
      ...p,
      updatedAt: new Date().toISOString(),
      milestones: p.milestones.map((m) =>
        m.id === milestoneId
          ? { ...m, completed: !m.completed, completedDate: m.completed ? undefined : new Date().toISOString().slice(0, 10) }
          : m
      )
    }));
  }

  removeMilestone(id: string, milestoneId: string): void {
    this.mutate(id, (p) => ({ ...p, updatedAt: new Date().toISOString(), milestones: p.milestones.filter((m) => m.id !== milestoneId) }));
  }

  addPublicUpdate(id: string, message: string): void {
    const now = new Date().toISOString();
    this.mutate(id, (p) => ({ ...p, updatedAt: now, updates: [{ id: newId('pu'), message: message.trim(), createdAt: now }, ...p.updates] }));
  }

  private mutate(id: string, fn: (p: Project) => Project): void {
    this.data.projects.update((list) => list.map((p) => (p.id === id ? fn(p) : p)));
  }
}
