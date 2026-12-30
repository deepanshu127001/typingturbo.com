import pool from '../data/passages/daily.json';
import { DAILY_SECONDS, dailySentences, dayKey, shiftDay, streak } from '../engine/Daily';
import { $ } from './dom';
import { readSaved, save } from './storage';
import type { Track } from './track';

/** The day the passage on screen belongs to, so a run that crosses midnight counts for the day it began. */
let day = dayKey(new Date());

const results = readSaved().daily;
const longDate = (key: string) => new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${key}T00:00:00Z`));

export const track: Track = {
  kind: 'daily',
  config: { mode: 'time', duration: DAILY_SECONDS },
  take() {
    day = dayKey(new Date());
    showDays();
    return dailySentences(day, pool).join(' ').split(' ');
  },
  label: () => `daily challenge, ${longDate(day)}`,
  sentences: pool,
  finished(summary) {
    const run = { wpm: Math.round(summary.wpm), accuracy: Math.floor(summary.accuracy), finished: summary.durationMs < DAILY_SECONDS * 1000 };
    // Walking away after one letter is not an attempt.
    if (!run.wpm) return;
    if (!results[day] || run.wpm > results[day].wpm) {
      results[day] = run;
      save((saved) => {
        if (run.wpm > (saved.daily[day]?.wpm ?? 0)) saved.daily[day] = run;
      });
    }
    showDays();
  },
};

function showDays(): void {
  $('#daily-date').textContent = longDate(day);
  const run = streak(results, day);
  $('#daily-streak').textContent = run === 1 ? '1 day' : `${run} days`;
  const today = results[day];
  $('#daily-today').textContent = today ? `${today.wpm} wpm, ${today.accuracy}%${today.finished ? '' : ' (time ran out)'}` : 'not tried yet';
  const week = Array.from({ length: 7 }, (_, i) => shiftDay(day, i - 6));
  $('#daily-week').replaceChildren(
    ...week.map((key) => {
      const item = document.createElement('li');
      const name = document.createElement('span');
      const score = document.createElement('strong');
      name.textContent = new Intl.DateTimeFormat('en-GB', { weekday: 'short', timeZone: 'UTC' }).format(new Date(`${key}T00:00:00Z`)).toLowerCase();
      score.textContent = results[key] ? String(results[key].wpm) : '\u2013';
      item.toggleAttribute('data-done', key in results);
      item.append(name, score);
      return item;
    }),
  );
}
