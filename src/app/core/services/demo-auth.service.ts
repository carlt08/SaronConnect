import { Injectable, computed, inject, signal } from '@angular/core';
import { saronConfig } from '../config/saron.config';
import { StaffRole } from '../models';
import { StorageService } from './storage.service';

const SESSION_KEY = 'demo-session';

interface DemoSession {
  email: string;
  role: StaffRole;
}

/**
 * DEMONSTRATION ONLY. This is not secure authentication: credentials are public and the session
 * lives in sessionStorage. Replace with real authentication when the backend exists.
 */
@Injectable({ providedIn: 'root' })
export class DemoAuthService {
  private readonly storage = inject(StorageService);
  private readonly session = signal<DemoSession | null>(this.storage.read<DemoSession>(SESSION_KEY, true));

  readonly isLoggedIn = computed(() => this.session() !== null);
  readonly role = computed<StaffRole | null>(() => this.session()?.role ?? null);

  login(email: string, password: string): boolean {
    const { demoLogin } = saronConfig;
    if (email.trim().toLowerCase() === demoLogin.email && password === demoLogin.password) {
      const session: DemoSession = { email: demoLogin.email, role: 'councillor' };
      this.storage.write(SESSION_KEY, session, true);
      this.session.set(session);
      return true;
    }
    return false;
  }

  logout(): void {
    this.storage.remove(SESSION_KEY, true);
    this.session.set(null);
  }
}
