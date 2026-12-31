import { cleanSettings, HISTORY_KEY, STORAGE_KEY, type Settings } from '../config/settings';
import type { DailyResult } from '../engine/Daily';

/** Everything the site remembers, apart from the list of finished runs in history.ts. It lives in this browser only and is never sent anywhere. */
export interface Saved {
  /** Only what the user changed, so new defaults still reach everyone else. */
  settings: Partial<Settings>;
  theme?: string;
  /** The chosen test, written the way it appears in the address bar. */
  test: string;
  /** Best wpm by kind of test. */
  bests: Record<string, number>;
  /** Best attempt at each day's challenge, by date. */
  daily: Record<string, DailyResult>;
}

/** Tolerates missing, blocked or damaged storage: the site then simply starts fresh. */
export function readSaved(): Saved {
  try {
    return cleanSaved(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}'));
  } catch {
    return cleanSaved({}); // private windows may refuse access
  }
}

/** Keeps only what is valid, whether it comes from this browser or from a backup file. */
export function cleanSaved(value: unknown): Saved {
  const raw = (value && typeof value === 'object' ? value : {}) as Record<string, unknown>;
  const daily = raw.daily && typeof raw.daily === 'object' ? Object.entries(raw.daily as Record<string, DailyResult>) : [];
  const bests = raw.bests && typeof raw.bests === 'object' ? Object.entries(raw.bests) : [];
  return {
    settings: cleanSettings(raw.settings),
    theme: typeof raw.theme === 'string' ? raw.theme : undefined,
    test: typeof raw.test === 'string' ? raw.test : '',
    bests: Object.fromEntries(bests.filter(([, wpm]) => Number.isFinite(wpm) && wpm > 0)),
    daily: Object.fromEntries(daily.filter(([day, result]) => /^\d{4}-\d\d-\d\d$/.test(day) && Number.isFinite(result?.wpm) && Number.isFinite(result.accuracy))),
  };
}

/** Reads again before writing, so two open tabs do not undo each other. */
export function save(change: (saved: Saved) => void): void {
  const saved = readSaved();
  change(saved);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(saved));
  } catch {
    // Full or blocked: the choice still holds until the page is closed.
  }
}

export function clearSaved(): boolean {
  try {
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem(HISTORY_KEY);
    return true;
  } catch {
    return false;
  }
}
