import { describe, expect, it } from 'vitest';
import { CODE_LANGUAGES, snippetsFor } from '../src/config/languages';
import pool from '../src/data/passages/daily.json';
import { codeWords } from '../src/engine/Code';
import { dailySentences, dayKey, SENTENCES_PER_DAY, shiftDay, streak } from '../src/engine/Daily';
import { TypingEngine, wordText } from '../src/engine/TypingEngine';

describe('code', () => {
  it('keeps line breaks, blank lines and indentation in front of each line', () => {
    expect(codeWords('if a:\n    go()\n\nend')).toEqual(['\nif', 'a:', '\n    go()', '\n\nend']);
  });

  it('never asks for the layout to be typed, and can rebuild it', () => {
    const words = codeWords('a\n  b');
    const engine = new TypingEngine(words, { durationMs: null });
    expect(engine.words.map((w) => w.target.join(''))).toEqual(['a', 'b']);
    expect(engine.words.map(wordText)).toEqual(words);
    engine.input('a\n', 0);
    engine.input('b', 100);
    expect(engine.state).toBe('results');
  });

  it.each(CODE_LANGUAGES.map((l) => l.id))('%s has four typable snippets', (id) => {
    const snippets = snippetsFor(id);
    expect(snippets).toHaveLength(4);
    for (const { title, code } of snippets) {
      expect(title).not.toBe('');
      // Plain ASCII, no tabs, nothing wide enough to wrap badly, and no double spaces that typing would drop.
      expect(code).toMatch(/^[ -~\n]+$/);
      for (const line of code.split('\n')) {
        expect(line.length).toBeLessThanOrEqual(64);
        expect(line.trim()).not.toMatch(/\s{2}/);
      }
    }
  });
});

describe('daily challenge', () => {
  it('gives everyone the same passage on a date and another the next day', () => {
    const today = dailySentences('2027-01-05', pool);
    expect(today).toHaveLength(SENTENCES_PER_DAY);
    expect(dailySentences('2027-01-05', pool)).toEqual(today);
    expect(dailySentences('2027-01-06', pool)).not.toEqual(today);
  });

  it('uses every sentence once before any returns', () => {
    const days = pool.length / SENTENCES_PER_DAY;
    let first = '2027-01-01';
    while ((Date.parse(first) / 86_400_000) % days) first = shiftDay(first, 1);
    const seen = Array.from({ length: days }, (_, i) => dailySentences(shiftDay(first, i), pool)).flat();
    expect(new Set(seen).size).toBe(pool.length);
  });

  it('is typable on any keyboard and hard throughout', () => {
    for (const sentence of pool) {
      expect(sentence).toMatch(/^[ -~]+$/);
      expect(sentence).toMatch(/\d/);
      expect(sentence.match(/[^\w\s]/g)!.length).toBeGreaterThan(2);
    }
  });

  it('counts a streak across months and leaves today open', () => {
    const run = { wpm: 50, accuracy: 95, finished: true };
    const results = { '2027-02-27': run, '2027-02-28': run, '2027-03-01': run };
    expect(streak(results, '2027-03-01')).toBe(3);
    expect(streak(results, '2027-03-02')).toBe(3);
    expect(streak(results, '2027-03-03')).toBe(0);
    expect(dayKey(new Date(2027, 2, 1, 23, 59))).toBe('2027-03-01');
  });
});
