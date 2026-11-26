import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, of } from 'rxjs';
import { saronConfig } from '../../config/saron.config';
import { StaffRole } from '../../models';
import { AuthService, SignedInUser } from '../auth.service';
import { SettingsService } from '../settings.service';
import { StorageService } from '../storage.service';

const SESSION_KEY = 'demo-session';

interface DemoSession {
  email: string;
  role: StaffRole;
}

/**
 * DEMONSTRATION ONLY. This is not secure authentication: credentials are public and the session
 * lives in sessionStorage. API mode uses ApiAuthService instead.
 */
@Injectable()
export class DemoAuthService extends AuthService {
  private readonly storage = inject(StorageService);
  private readonly settings = inject(SettingsService);
  private readonly session = signal<DemoSession | null>(this.storage.read<DemoSession>(SESSION_KEY, true));

  readonly user = computed<SignedInUser | null>(() => {
    const s = this.session();
    return s ? { email: s.email, role: s.role, fullName: this.settings.councillor().fullName } : null;
  });

  ensureSession(): Observable<boolean> {
    return of(this.isLoggedIn());
  }

  login(email: string, password: string): Observable<string | null> {
    const { demoLogin } = saronConfig;
    if (email.trim().toLowerCase() === demoLogin.email && password === demoLogin.password) {
      const session: DemoSession = { email: demoLogin.email, role: 'councillor' };
      this.storage.write(SESSION_KEY, session, true);
      this.session.set(session);
      return of(null);
    }
    return of('Those details do not match the demo login. Use the demo credentials below.');
  }

  logout(): Observable<unknown> {
    this.markSignedOut();
    return of(true);
  }

  markSignedOut(): void {
    this.storage.remove(SESSION_KEY, true);
    this.session.set(null);
  }
}
