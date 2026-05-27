import { effect, Injectable, signal } from '@angular/core';

/** The two supported visual themes. */
export type Theme = 'dark' | 'cream';

/** localStorage key for persisting the user's theme preference. */
const STORAGE_KEY = 'user_theme';

/**
 * Global theme management service.
 *
 * Maintains the current theme as an Angular Signal and synchronises it
 * with both `localStorage` (for persistence across reloads) and the
 * `data-theme` attribute on `<html>` (for CSS variable switching).
 *
 * Inject this service in any component that needs to read or toggle
 * the active theme.
 */
@Injectable({ providedIn: 'root' })
export class ThemeService {
  /** Reactive theme state — drives all UI theming. */
  readonly currentTheme = signal<Theme>(this.getInitialTheme());

  constructor() {
    // Automatically apply the theme to the DOM whenever the signal changes.
    effect(() => {
      const theme = this.currentTheme();
      document.documentElement.setAttribute('data-theme', theme);
      localStorage.setItem(STORAGE_KEY, theme);
    });
  }

  /** Flip between dark ↔ cream. */
  toggleTheme(): void {
    this.currentTheme.update((t) => (t === 'dark' ? 'cream' : 'dark'));
  }

  /** Set a specific theme. */
  setTheme(theme: Theme): void {
    this.currentTheme.set(theme);
  }

  // ─── Private ───────────────────────────────────────────────────

  /** Reads the persisted preference, falling back to 'dark'. */
  private getInitialTheme(): Theme {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored === 'cream' || stored === 'dark') {
        return stored;
      }
    } catch {
      // localStorage may be unavailable (SSR, privacy mode).
    }
    return 'dark';
  }
}
