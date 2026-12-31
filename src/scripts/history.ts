import { HISTORY_KEY } from '../config/settings';

/** One finished test or game. Kept in this browser only; the text typed is never part of it. */
export interface Run {
  /** When it ended, in milliseconds since 1970. */
  at: number;
  kind: 'test' | 'code' | 'daily' | 'lesson' | 'practice' | 'game';
  /** What was done, such as "30 seconds, english" or "Bubble pop". */
  name: string;
  /** Words per minute, or the score of a game. */
  score: number;
  /** Games only: what the score counts. */
  unit?: string;
  raw?: number;
  accuracy?: number;
  consistency?: number;
  seconds?: number;
}

/** Around 600 KB, well inside the 5 MB browsers allow. Beyond it the oldest runs make room. */
const LIMIT = 5000;
const KINDS = ['test', 'code', 'daily', 'lesson', 'practice', 'game'];

/** Keeps only entries that have the shape of a run. */
export const cleanRuns = (runs: unknown): Run[] =>
  Array.isArray(runs) ? runs.filter((run) => run && Number.isFinite(run.at) && Number.isFinite(run.score) && typeof run.name === 'string' && KINDS.includes(run.kind)) : [];

export function readRuns(): Run[] {
  try {
    return cleanRuns(JSON.parse(localStorage.getItem(HISTORY_KEY) ?? '[]'));
  } catch {
    return [];
  }
}

export const addRun = (run: Omit<Run, 'at'>): boolean => writeRuns([...readRuns(), { at: Date.now(), ...run }]);

export function writeRuns(all: Run[]): boolean {
  let runs = all.slice(-LIMIT);
  // Storage may be full; giving up the oldest half usually makes the newest fit.
  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      localStorage.setItem(HISTORY_KEY, JSON.stringify(runs));
      return true;
    } catch {
      runs = runs.slice(Math.ceil(runs.length / 2));
    }
  }
  return false;
}

export function clearRuns(): boolean {
  try {
    localStorage.removeItem(HISTORY_KEY);
    return true;
  } catch {
    return false;
  }
}
