import { Injectable } from '@angular/core';

const PREFIX = 'saronconnect:';

/** The only place in the app that touches browser storage. */
@Injectable({ providedIn: 'root' })
export class StorageService {
  read<T>(key: string, session = false): T | null {
    try {
      const raw = this.area(session).getItem(PREFIX + key);
      return raw === null ? null : (JSON.parse(raw) as T);
    } catch {
      return null;
    }
  }

  write(key: string, value: unknown, session = false): boolean {
    try {
      this.area(session).setItem(PREFIX + key, JSON.stringify(value));
      return true;
    } catch (error) {
      console.warn('SaronConnect: could not save to browser storage.', error);
      return false;
    }
  }

  remove(key: string, session = false): void {
    try {
      this.area(session).removeItem(PREFIX + key);
    } catch {
      // Storage unavailable (private mode); nothing to remove.
    }
  }

  private area(session: boolean): Storage {
    return session ? sessionStorage : localStorage;
  }
}
