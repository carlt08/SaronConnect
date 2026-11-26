import { Signal, computed } from '@angular/core';
import { Observable } from 'rxjs';

export interface SignedInUser {
  email: string;
  fullName: string;
  /** Administrator, Councillor or Resident (API); councillor in demo mode. */
  role: string;
}

/** Staff sign-in. Implemented by DemoAuthService (public demo credentials) and ApiAuthService (ASP.NET Core Identity). */
export abstract class AuthService {
  abstract readonly user: Signal<SignedInUser | null>;
  readonly isLoggedIn = computed(() => this.user() !== null);
  /** Only administrators and councillors may use the admin area. */
  readonly isStaff = computed(() => ['administrator', 'councillor'].includes(this.user()?.role.toLowerCase() ?? ''));

  /** Resolves the current session (API: asks the server once). Emits whether a user is signed in. */
  abstract ensureSession(): Observable<boolean>;
  /** Emits null on success or an error message for the login form. */
  abstract login(email: string, password: string): Observable<string | null>;
  abstract logout(): Observable<unknown>;
  /** Clears local state when the server reports the session has ended. */
  abstract markSignedOut(): void;
}
