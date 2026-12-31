import { cleanRuns, readRuns, writeRuns, type Run } from './history';
import { cleanSaved, readSaved, save, type Saved } from './storage';

/** Everything this browser remembers, as one file the visitor keeps. */
export const makeBackup = (): string => JSON.stringify({ site: 'typingturbo', version: 1, saved: readSaved(), runs: readRuns() }, null, 2);

/** Reads a backup, or the plain list of results that earlier downloads held. */
export function parseBackup(text: string): { saved?: Saved; runs: Run[] } | undefined {
  try {
    const file: unknown = JSON.parse(text);
    if (Array.isArray(file)) {
      const runs = cleanRuns(file);
      return runs.length ? { runs } : undefined;
    }
    if (!file || typeof file !== 'object' || (file as { site?: unknown }).site !== 'typingturbo') return undefined;
    const { saved, runs } = file as { saved?: unknown; runs?: unknown };
    return { saved: cleanSaved(saved), runs: cleanRuns(runs) };
  } catch {
    return undefined;
  }
}

/** Both lists in order of time, each run once. */
export function mergeRuns(a: Run[], b: Run[]): Run[] {
  const all = new Map([...a, ...b].map((run) => [`${run.at}|${run.name}|${run.score}`, run]));
  return [...all.values()].sort((x, y) => x.at - y.at);
}

/** Adds a backup to what is here. Better scores win, so restoring twice or into a used browser loses nothing. */
export function mergeSaved(here: Saved, backup: Saved): void {
  here.settings = { ...backup.settings, ...here.settings };
  here.theme ??= backup.theme;
  here.test ||= backup.test;
  for (const [kind, wpm] of Object.entries(backup.bests)) here.bests[kind] = Math.max(wpm, here.bests[kind] ?? 0);
  for (const [day, result] of Object.entries(backup.daily)) if (result.wpm > (here.daily[day]?.wpm ?? 0)) here.daily[day] = result;
}

/** Returns how many runs were new, or undefined if the file is no backup or could not be saved. */
export function restoreBackup(text: string): number | undefined {
  const backup = parseBackup(text);
  if (!backup) return undefined;
  const before = readRuns();
  const merged = mergeRuns(before, backup.runs);
  if (!writeRuns(merged)) return undefined;
  if (backup.saved) save((saved) => mergeSaved(saved, backup.saved!));
  return Math.max(0, readRuns().length - before.length);
}
