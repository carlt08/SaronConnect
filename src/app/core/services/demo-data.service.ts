import { Injectable, Signal, WritableSignal, inject, signal } from '@angular/core';
import { Announcement, AppSettings, Case, Councillor, Notification, Project } from '../models';
import {
  buildSeedAnnouncements,
  buildSeedCases,
  buildSeedCouncillor,
  buildSeedNotifications,
  buildSeedProjects,
  buildSeedSettings
} from '../data/demo-seed';
import { StorageService } from './storage.service';

const SCHEMA_VERSION = 1;
const SCHEMA_KEY = 'demo-schema';

/** A signal whose value is persisted to browser storage and can be reset to its seed. */
export class PersistedState<T> {
  private readonly state: WritableSignal<T>;
  readonly value: Signal<T>;

  constructor(
    private readonly storage: StorageService,
    readonly key: string,
    private readonly seed: () => T
  ) {
    const stored = storage.read<T>(key);
    this.state = signal<T>(stored ?? seed());
    if (stored === null) {
      storage.write(key, this.state());
    }
    this.value = this.state.asReadonly();
  }

  set(next: T): void {
    this.state.set(next);
    this.storage.write(this.key, next);
  }

  update(fn: (current: T) => T): void {
    this.set(fn(this.state()));
  }

  reset(): void {
    this.set(this.seed());
  }
}

/**
 * Seeds and persists all demonstration data in the browser.
 * Replace the services that depend on this class with HTTP implementations when the API exists.
 */
@Injectable({ providedIn: 'root' })
export class DemoDataService {
  private readonly storage = inject(StorageService);
  private readonly schemaChecked = this.ensureSchema();

  readonly cases = new PersistedState<Case[]>(this.storage, 'cases', buildSeedCases);
  readonly projects = new PersistedState<Project[]>(this.storage, 'projects', buildSeedProjects);
  readonly announcements = new PersistedState<Announcement[]>(this.storage, 'announcements', buildSeedAnnouncements);
  readonly councillor = new PersistedState<Councillor>(this.storage, 'councillor', buildSeedCouncillor);
  readonly settings = new PersistedState<AppSettings>(this.storage, 'settings', buildSeedSettings);
  readonly notifications = new PersistedState<Notification[]>(this.storage, 'notifications', () =>
    buildSeedNotifications(this.cases.value())
  );

  /** Restores all demonstration data to its original seed. */
  reset(): void {
    this.cases.reset();
    this.projects.reset();
    this.announcements.reset();
    this.councillor.reset();
    this.settings.reset();
    this.notifications.reset();
  }

  private ensureSchema(): boolean {
    if (this.storage.read<number>(SCHEMA_KEY) !== SCHEMA_VERSION) {
      ['cases', 'projects', 'announcements', 'councillor', 'settings', 'notifications'].forEach((k) => this.storage.remove(k));
      this.storage.write(SCHEMA_KEY, SCHEMA_VERSION);
    }
    return true;
  }
}
