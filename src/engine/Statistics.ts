import type { Keystroke, Word } from './TypingEngine';

/**
 * Formulas
 *   wpm         (correct final characters / 5) / minutes
 *   raw         (all printable attempts / 5) / minutes
 *   accuracy    correct printable attempts / all printable attempts
 *   consistency 100 * (1 - standard deviation / mean) of per-second raw speed, floored at 0
 *
 * A space counts as a printable attempt, and is correct when the word before it
 * was typed to at least its full length. "Final" errors are still on screen when
 * the test ends; "corrected" ones were typed and then deleted.
 */
export interface Summary {
  wpm: number;
  raw: number;
  accuracy: number;
  consistency: number;
  durationMs: number;
  correct: number;
  incorrect: number;
  corrected: number;
  extra: number;
  missed: number;
  keystrokes: number;
  /** Raw WPM for each second of the test. */
  series: number[];
}

export function summarise(words: Word[], index: number, log: Keystroke[], durationMs: number): Summary {
  let correct = 0;
  let incorrect = 0;
  let extra = 0;
  let missed = 0;

  for (let i = 0; i <= index && i < words.length; i++) {
    const { target, typed } = words[i];
    typed.forEach((c, n) => {
      if (n >= target.length) extra++;
      else if (c === target[n]) correct++;
      else incorrect++;
    });
    if (i < index) {
      missed += Math.max(0, target.length - typed.length);
      if (typed.length >= target.length) correct++; // the space that ended this word
    }
  }

  const attempts = log.filter((k) => k.key !== 'Backspace');
  const correctAttempts = attempts.filter((k) => k.ok).length;
  const wrongLetters = attempts.filter((k) => !k.ok && k.key !== ' ').length;
  const minutes = durationMs / 60000;
  const perMinute = (characters: number) => (minutes > 0 ? characters / 5 / minutes : 0);
  const series = speedSeries(attempts, durationMs);

  return {
    wpm: perMinute(correct),
    raw: perMinute(attempts.length),
    accuracy: attempts.length ? (correctAttempts / attempts.length) * 100 : 0,
    consistency: consistency(series),
    durationMs,
    correct,
    incorrect,
    corrected: Math.max(0, wrongLetters - incorrect - extra),
    extra,
    missed,
    keystrokes: log.length,
    series,
  };
}

function speedSeries(attempts: Keystroke[], durationMs: number): number[] {
  const seconds = durationMs / 1000;
  const buckets = new Array<number>(Math.max(1, Math.ceil(seconds))).fill(0);
  for (const { t } of attempts) buckets[Math.min(buckets.length - 1, Math.floor(t / 1000))]++;
  const tail = seconds - Math.floor(seconds);
  // Scale a partial last second; drop it when it is too short to be meaningful.
  if (tail > 0 && buckets.length > 1) {
    if (tail < 0.5) buckets.pop();
    else buckets[buckets.length - 1] /= tail;
  }
  return buckets.map((count) => count * 12);
}

function consistency(series: number[]): number {
  const mean = series.reduce((a, b) => a + b, 0) / series.length;
  if (!mean) return 0;
  const deviation = Math.sqrt(series.reduce((sum, v) => sum + (v - mean) ** 2, 0) / series.length);
  return Math.max(0, 100 * (1 - deviation / mean));
}
