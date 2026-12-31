import { describe, expect, it } from 'vitest';
import { LESSONS } from '../src/config/lessons';
import bank from '../src/data/words/bank.json';
import common from '../src/data/words/common.json';
import { keyFor, learnt, lessonWords } from '../src/engine/Lesson';
import { makeBackup, mergeRuns, mergeSaved, parseBackup } from '../src/scripts/backup';
import type { Run } from '../src/scripts/history';
import { cleanSaved } from '../src/scripts/storage';

const pool = [...common.english, ...bank.adjectives, ...bank.nouns, ...bank.verbs, ...bank.adverbs];

describe('lessons', () => {
  it.each(LESSONS.map((lesson) => [lesson.name, lesson] as const))('%s asks only for keys already taught', (_, lesson) => {
    for (let round = 0; round < 20; round++) {
      const words = lessonWords(lesson, pool);
      expect(words.length).toBeGreaterThanOrEqual(30);
      expect(words.length).toBeLessThanOrEqual(45);
      expect(words.every((word) => word && !/\s/.test(word))).toBe(true);
      for (const character of words.join('')) {
        const stroke = keyFor(character);
        expect(stroke, character).toBeDefined();
        // The symbols lesson uses the number row for its shifted keys.
        expect(learnt(lesson), character).toContain(stroke!.key);
      }
    }
  });

  it('gives every new key plenty of practice', () => {
    for (const lesson of Array.from({ length: 30 }, () => LESSONS).flat()) {
      const text = lessonWords(lesson, pool).join('').toLowerCase();
      for (const key of lesson.keys) expect([...text].filter((c) => keyFor(c)?.key === key).length, `${lesson.name}: ${key}`).toBeGreaterThanOrEqual(2);
    }
  });

  it('closes every quote and bracket', () => {
    const text = lessonWords(LESSONS.at(-1)!, pool).join(' ');
    expect(text.split('"').length % 2).toBe(1);
    expect(text.split('(').length).toBe(text.split(')').length);
  });

  it('knows the finger and the Shift key', () => {
    expect(keyFor('f')).toEqual({ key: 'f', finger: 'left index' });
    expect(keyFor('A')).toEqual({ key: 'a', finger: 'left little', shift: 'right' });
    expect(keyFor('?')).toEqual({ key: '/', finger: 'right little', shift: 'left' });
    expect(keyFor('ß')).toBeUndefined();
  });
});

describe('backups', () => {
  const run = (at: number, score = 60): Run => ({ at, kind: 'test', name: '30 seconds, english', score });

  it('refuses anything that is not one', () => {
    for (const text of ['', 'hello', 'null', '7', '{}', '[]', '{"site":"other","runs":[]}', '[{"at":"x"}]']) expect(parseBackup(text), text).toBeUndefined();
  });

  it('reads its own files and the older plain lists, dropping damaged entries', () => {
    expect(parseBackup(makeBackup())).toMatchObject({ runs: [] });
    expect(parseBackup(JSON.stringify([run(1)]))!.runs).toEqual([run(1)]);
    const file = { site: 'typingturbo', version: 1, saved: { settings: { volume: 9000 }, bests: { a: 70, b: 'x' } }, runs: [run(2), { at: 3 }, null] };
    const backup = parseBackup(JSON.stringify(file))!;
    expect(backup.runs).toEqual([run(2)]);
    expect(backup.saved).toMatchObject({ settings: {}, bests: { a: 70 } });
  });

  it('adds without losing or doubling anything', () => {
    expect(mergeRuns([run(3), run(5)], [run(1), run(3)])).toEqual([run(1), run(3), run(5)]);
    const here = cleanSaved({ settings: { volume: 20 }, bests: { a: 80, b: 40 } });
    mergeSaved(here, cleanSaved({ settings: { volume: 90, liveStats: true }, theme: 'solo', bests: { a: 70, b: 55, c: 30 }, daily: { '2027-01-01': { wpm: 50, accuracy: 97, finished: true } } }));
    expect(here).toMatchObject({ settings: { volume: 20, liveStats: true }, theme: 'solo', bests: { a: 80, b: 55, c: 30 }, daily: { '2027-01-01': { wpm: 50 } } });
  });
});
