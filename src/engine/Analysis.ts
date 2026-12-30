import type { Keystroke, Word } from './TypingEngine';

/**
 * Works out where a run went wrong from its keystroke log.
 *
 * A "mistake" here is the first wrong key of a run of wrong keys. Skipping one
 * letter shifts everything after it, and blaming each shifted letter would point
 * at keys the typist has no trouble with. A mistake belongs to the letter the
 * passage wanted, not to the key that was pressed.
 *
 * "Pace" is the median time in milliseconds from the previous correct key to
 * this one. Gaps over MAX_GAP are pauses, not typing, and are left out.
 */
export interface KeyStat {
  /** One lower-case character, or a pair of them. */
  key: string;
  attempts: number;
  mistakes: number;
  /** Null when there were too few clean samples to say. */
  pace: number | null;
  /** What was pressed instead, most frequent first. A space means the letter was skipped. */
  instead: string[];
}

export interface Slip {
  position: number;
  expected: string;
  typed: string;
}

export interface WordStat {
  word: string;
  slips: Slip[];
  extra: number;
}

export interface Moment {
  /** Seconds from the start of the run. */
  from: number;
  to: number;
  raw: number;
  /** Raw speed averaged with the neighbouring moments. */
  smooth: number;
  mistakes: number;
  words: string;
}

export interface Targets {
  basis: 'mistakes' | 'speed';
  keys: string[];
  pairs: string[];
  words: string[];
}

export interface Analysis {
  timeline: Moment[];
  keys: KeyStat[];
  pairs: KeyStat[];
  words: WordStat[];
  mistakes: number;
  /** Median pace over every key. */
  pace: number | null;
  /** Null when the run shows nothing worth practising. */
  targets: Targets | null;
}

const MAX_GAP = 1500;
const MIN_SAMPLES = 2;
const MAX_MOMENTS = 60;

interface Tally {
  attempts: number;
  mistakes: number;
  gaps: number[];
  instead: Map<string, number>;
}

export function analyse(words: Word[], log: Keystroke[], durationMs: number): Analysis {
  const keys = new Map<string, Tally>();
  const pairs = new Map<string, Tally>();
  const troubled = new Map<number, WordStat>();
  const mistakeTimes: number[] = [];
  const gaps: number[] = [];
  let previous: Keystroke | undefined;
  let slipping = false;

  for (const stroke of log) {
    if (stroke.key === 'Backspace') {
      previous = undefined;
      slipping = false;
      continue;
    }
    if (previous && previous.word !== stroke.word) slipping = false;
    const { target } = words[stroke.word];
    const early = stroke.key === ' ' && !stroke.ok;
    const expected = early ? target[stroke.position] : stroke.expected;
    const isLetter = expected !== undefined && stroke.position < target.length;
    const tallies = expected === undefined ? [] : [tally(keys, expected.toLowerCase())];
    if (isLetter && stroke.position > 0) tallies.push(tally(pairs, (target[stroke.position - 1] + expected).toLowerCase()));

    if (stroke.ok) {
      slipping = false;
      const gap = previous?.ok ? stroke.t - previous.t : 0;
      const timed = gap > 0 && gap <= MAX_GAP;
      if (timed) gaps.push(gap);
      for (const entry of tallies) {
        entry.attempts++;
        if (timed) entry.gaps.push(gap);
      }
    } else if (!slipping) {
      slipping = true;
      mistakeTimes.push(stroke.t);
      for (const entry of tallies) {
        entry.attempts++;
        entry.mistakes++;
        entry.instead.set(stroke.key, (entry.instead.get(stroke.key) ?? 0) + 1);
      }
      const word = troubled.get(stroke.word) ?? { word: target.join(''), slips: [], extra: 0 };
      if (expected === undefined) word.extra++;
      else word.slips.push({ position: stroke.position, expected, typed: stroke.key });
      troubled.set(stroke.word, word);
    }
    previous = stroke;
  }

  const keyStats = toStats(keys);
  const pairStats = toStats(pairs);
  const wordStats = [...troubled.values()].sort((a, b) => b.slips.length + b.extra - (a.slips.length + a.extra));
  const pace = median(gaps);
  return {
    timeline: toTimeline(words, log, mistakeTimes, durationMs),
    keys: keyStats,
    pairs: pairStats,
    words: wordStats,
    mistakes: mistakeTimes.length,
    pace,
    targets: findTargets(keyStats, pairStats, wordStats, pace),
  };
}

export const mostMissed = (stats: KeyStat[]): KeyStat[] => stats.filter((s) => s.mistakes > 0).sort((a, b) => weight(b) - weight(a));

export const slowest = (stats: KeyStat[]): KeyStat[] =>
  stats.filter((s) => s.pace !== null && s.key !== ' ').sort((a, b) => b.pace! - a.pace!);

/** Favours letters missed often, both in count and as a share of their attempts. */
const weight = (s: KeyStat): number => s.mistakes ** 2 / (s.attempts + 2);

function findTargets(keys: KeyStat[], pairs: KeyStat[], words: WordStat[], pace: number | null): Targets | null {
  if (words.length) {
    return {
      basis: 'mistakes',
      keys: mostMissed(keys).slice(0, 3).map((s) => s.key),
      // One slip on a pair says no more than the slip on its letter; two are a pattern.
      pairs: mostMissed(pairs).filter((s) => s.mistakes > 1).slice(0, 2).map((s) => s.key),
      words: [...new Set(words.map((w) => w.word))].slice(0, 5),
    };
  }
  if (pace === null) return null;
  const slow = (stats: KeyStat[], count: number) => slowest(stats).filter((s) => s.pace! > pace * 1.15).slice(0, count).map((s) => s.key);
  const targets: Targets = { basis: 'speed', keys: slow(keys, 3), pairs: slow(pairs, 2), words: [] };
  return targets.keys.length + targets.pairs.length ? targets : null;
}

function toTimeline(words: Word[], log: Keystroke[], mistakeTimes: number[], durationMs: number): Moment[] {
  const size = Math.max(1, Math.ceil(durationMs / 1000 / MAX_MOMENTS)) * 1000;
  // A short tail joins the moment before it, because its speed would be mostly noise.
  const count = Math.max(1, Math.round(durationMs / size));
  const slot = (t: number) => Math.min(count - 1, Math.floor(t / size));
  const strokes = new Array<number>(count).fill(0);
  const mistakes = new Array<number>(count).fill(0);
  const typed = Array.from({ length: count }, () => new Set<number>());
  for (const { key, t, word } of log) {
    if (key === 'Backspace') continue;
    strokes[slot(t)]++;
    typed[slot(t)].add(word);
  }
  for (const t of mistakeTimes) mistakes[slot(t)]++;

  const ends = strokes.map((_, i) => (i === count - 1 ? durationMs : (i + 1) * size));
  const speed = (first: number, last: number) => {
    const ms = ends[last] - first * size;
    const total = strokes.slice(first, last + 1).reduce((a, b) => a + b, 0);
    return ms > 0 ? total / 5 / (ms / 60000) : 0;
  };
  return strokes.map((_, i) => ({
    from: (i * size) / 1000,
    to: ends[i] / 1000,
    raw: speed(i, i),
    smooth: speed(Math.max(0, i - 1), Math.min(count - 1, i + 1)),
    mistakes: mistakes[i],
    words: [...typed[i]].map((index) => words[index].target.join('')).join(' '),
  }));
}

function tally(map: Map<string, Tally>, key: string): Tally {
  let entry = map.get(key);
  if (!entry) map.set(key, (entry = { attempts: 0, mistakes: 0, gaps: [], instead: new Map() }));
  return entry;
}

function toStats(map: Map<string, Tally>): KeyStat[] {
  return [...map].map(([key, { attempts, mistakes, gaps, instead }]) => ({
    key,
    attempts,
    mistakes,
    pace: gaps.length >= MIN_SAMPLES ? median(gaps) : null,
    instead: [...instead].sort((a, b) => b[1] - a[1]).map(([typed]) => typed),
  }));
}

function median(values: number[]): number | null {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const middle = sorted.length >> 1;
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}
