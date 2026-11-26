import { DatePipe } from '@angular/common';
import { Component, DestroyRef, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Subscription } from 'rxjs';
import { CASE_CATEGORIES, labelOf } from '../../core/config/labels.config';
import { saronConfig } from '../../core/config/saron.config';
import { PublicCaseView } from '../../core/models';
import { CaseService } from '../../core/services/case.service';
import { BadgeComponent } from '../../shared/components/badge/badge.component';
import { EmptyStateComponent } from '../../shared/components/empty-state/empty-state.component';
import { IconComponent } from '../../shared/components/icon/icon.component';
import { LoadingComponent } from '../../shared/components/loading/loading.component';
import { PageHeaderComponent } from '../../shared/components/page-header/page-header.component';

type LookupState = 'idle' | 'loading' | 'found' | 'not-found';

@Component({
  selector: 'app-track-page',
  imports: [ReactiveFormsModule, RouterLink, DatePipe, PageHeaderComponent, BadgeComponent, IconComponent, LoadingComponent, EmptyStateComponent],
  templateUrl: './track.page.html',
  styleUrl: './track.page.scss'
})
export class TrackPage {
  private readonly cases = inject(CaseService);
  private readonly router = inject(Router);
  private lookupSub?: Subscription;

  readonly reference = input<string>();

  protected readonly state = signal<LookupState>('idle');
  protected readonly result = signal<PublicCaseView | null>(null);
  protected readonly demoMode = saronConfig.demoMode;
  protected readonly needsPhone = this.cases.trackingNeedsPhone;
  protected readonly notRecorded = 'Not recorded yet';

  protected readonly field = new FormControl('', {
    nonNullable: true,
    validators: [Validators.required, Validators.pattern(/^\s*SC-\d{4}-\d{3,6}\s*$/i)]
  });

  protected readonly phone = new FormControl('', {
    nonNullable: true,
    validators: this.needsPhone ? [Validators.required, Validators.pattern(/^(\+27|0)[0-9 ()-]{8,14}$/)] : []
  });

  protected readonly demoReferences = computed(() => this.cases.newestFirst().slice(0, 4).map((c) => c.reference));
  protected readonly categoryLabel = computed(() => labelOf(CASE_CATEGORIES, this.result()?.category));
  protected readonly timeline = computed(() => [...(this.result()?.updates ?? [])].reverse());

  constructor() {
    inject(DestroyRef).onDestroy(() => this.lookupSub?.unsubscribe());
    effect(() => {
      const ref = this.reference();
      if (ref) {
        untracked(() => {
          this.field.setValue(ref);
          // In API mode the lookup waits for the phone number.
          if (this.needsPhone && this.phone.invalid) {
            this.state.set('idle');
            this.result.set(null);
          } else {
            this.lookup(ref);
          }
        });
      } else {
        untracked(() => {
          this.state.set('idle');
          this.result.set(null);
        });
      }
    });
  }

  protected submit(): void {
    this.field.markAsTouched();
    this.phone.markAsTouched();
    if (this.field.invalid || this.phone.invalid) return;
    const ref = this.field.value.trim().toUpperCase();
    if (ref === this.reference()?.toUpperCase()) {
      this.lookup(ref);
    } else {
      void this.router.navigate(['/track', ref]);
    }
  }

  protected useDemo(ref: string): void {
    void this.router.navigate(['/track', ref]);
  }

  private lookup(ref: string): void {
    this.lookupSub?.unsubscribe();
    this.state.set('loading');
    this.result.set(null);
    this.lookupSub = this.cases.track(ref, this.needsPhone ? this.phone.value.trim() : undefined).subscribe((view) => {
      this.result.set(view);
      this.state.set(view ? 'found' : 'not-found');
    });
  }
}
