import { Signal, computed } from '@angular/core';
import { Observable } from 'rxjs';
import { Project, ProjectInput, ProjectMilestone } from '../models';

/** Development projects. Implemented by DemoProjectService and ApiProjectService. */
export abstract class ProjectService {
  abstract readonly all: Signal<Project[]>;
  readonly activeCount = computed(() => this.all().filter((p) => p.status === 'in-progress' || p.status === 'delayed').length);

  abstract load(): Observable<unknown>;
  abstract create(input: ProjectInput, milestones?: Omit<ProjectMilestone, 'id'>[]): Observable<Project>;
  abstract update(id: string, input: Partial<ProjectInput>): void;
  abstract delete(id: string): void;
  abstract addMilestone(id: string, title: string, targetDate: string): void;
  abstract toggleMilestone(id: string, milestoneId: string): void;
  abstract removeMilestone(id: string, milestoneId: string): void;
  abstract addPublicUpdate(id: string, message: string): void;

  getById(id: string): Project | undefined {
    return this.all().find((p) => p.id === id);
  }
}
