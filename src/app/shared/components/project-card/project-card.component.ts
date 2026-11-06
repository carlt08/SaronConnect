import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IMAGES } from '../../../core/config/images.config';
import { Project } from '../../../core/models';
import { BadgeComponent } from '../badge/badge.component';
import { IconComponent } from '../icon/icon.component';
import { ProgressBarComponent } from '../progress-bar/progress-bar.component';
import { SafeImageComponent } from '../safe-image/safe-image.component';

@Component({
  selector: 'app-project-card',
  imports: [RouterLink, DatePipe, BadgeComponent, IconComponent, ProgressBarComponent, SafeImageComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <article class="card card--interactive proj">
      <div class="proj__media">
        <app-safe-image class="proj__img" [src]="project().imageUrl" [fallback]="fallback" [alt]="'Illustration for ' + project().title" />
        @if (project().isDemo) {
          <span class="badge badge--demo proj__demo">Demonstration project</span>
        }
      </div>
      <div class="proj__body">
        <div class="row">
          <app-badge kind="projectStatus" [value]="project().status" />
          <app-badge kind="projectCategory" [value]="project().category" />
        </div>
        <h3><a [routerLink]="['/development', project().id]" class="link-reset proj__link">{{ project().title }}</a></h3>
        <p class="muted proj__desc">{{ project().description }}</p>
        <p class="small muted proj__loc"><app-icon name="map-pin" /> {{ project().location }}</p>
        <div>
          <div class="proj__progress-label small"><span>Progress</span><strong>{{ project().progress }}%</strong></div>
          <app-progress-bar [value]="project().progress" [tone]="project().status === 'delayed' ? 'danger' : 'success'" [label]="'Progress for ' + project().title" />
        </div>
        <p class="small muted proj__dates">
          Expected completion: {{ project().expectedCompletion | date: 'd MMM y' }}
        </p>
      </div>
    </article>
  `,
  styles: `
    :host {
      display: block;
    }
    .proj {
      height: 100%;
      overflow: hidden;
      position: relative;
      display: flex;
      flex-direction: column;
    }
    .proj__media {
      position: relative;
    }
    .proj__img {
      height: 10rem;
    }
    .proj__demo {
      position: absolute;
      left: 0.7rem;
      top: 0.7rem;
    }
    .proj__body {
      padding: 1rem 1.1rem 1.1rem;
      display: grid;
      gap: 0.55rem;
      align-content: start;
      flex: 1;
    }
    h3,
    p {
      margin: 0;
    }
    .proj__desc {
      display: -webkit-box;
      -webkit-line-clamp: 3;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }
    .proj__loc {
      display: flex;
      align-items: center;
      gap: 0.35rem;
    }
    .proj__link::after {
      content: '';
      position: absolute;
      inset: 0;
    }
    .proj__progress-label {
      display: flex;
      justify-content: space-between;
      margin-bottom: 0.3rem;
    }
  `
})
export class ProjectCardComponent {
  readonly project = input.required<Project>();
  protected readonly fallback = IMAGES.placeholders.project;
}
