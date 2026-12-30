import { describe, expect, it } from 'vitest';
import english from '../src/data/passages/english.json';
import bank from '../src/data/words/bank.json';
import { analyse, type Targets } from '../src/engine/Analysis';
import { buildDrill, buildParagraph } from '../src/engine/Exercise';
import { TypingEngine } from '../src/engine/TypingEngine';

/** Types each entry as one word. "<" is a backspace. Every key takes `step` ms, or what `slow` says. */
function run(words: string[], typed: string[], slow: Record<string, number> = {}, step = 100) {
  let now = 0;
  let duration = 0;
  const engine = new TypingEngine(words, { durationMs: null }, { finish: (s) => (duration = s.durationMs) });
  typed.forEach((entry, i) => {
    let text = '';
    for (const c of i < typed.length - 1 ? `${entry} ` : entry) {
      text = c === '<' ? text.slice(0, -1) : text + c;
      engine.input(text, (now += slow[c] ?? step));
    }
  });
  if (engine.state === 'running') engine.finish(now);
  return analyse(engine.words, engine.log, duration || now);
}
const key = (a: ReturnType<typeof run>, k: string) => a.keys.find((s) => s.key === k);

describe('analyse', () => {
  it('blames the letter that was wanted and remembers what was typed', () => {
    const a = run(['cat', 'dog'], ['cst<<at', 'dog']);
    expect(key(a, 'a')).toMatchObject({ attempts: 2, mistakes: 1, instead: ['s'] });
    expect(a.words).toEqual([{ word: 'cat', extra: 0, slips: [{ position: 1, expected: 'a', typed: 's' }] }]);
    expect(a.mistakes).toBe(1);
  });

  it('counts a skipped letter once, not every letter it shifted', () => {
    const a = run(['quick', 'dog'], ['quik', 'dog']);
    expect(a.mistakes).toBe(1);
    expect(key(a, 'c')!.mistakes).toBe(1);
    expect(key(a, 'k')?.mistakes ?? 0).toBe(0);
  });

  it('blames the missing letter for an early space, and the word for an extra one', () => {
    const early = run(['cat', 'dog'], ['ca', 'dog']);
    expect(key(early, 't')).toMatchObject({ mistakes: 1, instead: [' '] });
    const extra = run(['cat', 'dog'], ['cats', 'dog']);
    expect(extra.words[0]).toMatchObject({ word: 'cat', extra: 1, slips: [] });
    expect(extra.targets).toMatchObject({ basis: 'mistakes', words: ['cat'], keys: [] });
  });

  it('targets slow keys after a clean run', () => {
    const a = run(['pat', 'pan', 'tap', 'nap'], ['pat', 'pan', 'tap', 'nap'], { p: 400 });
    expect(a.mistakes).toBe(0);
    expect(a.targets).toMatchObject({ basis: 'speed', keys: ['p'] });
  });

  it('ignores pauses and has nothing to suggest for an even run', () => {
    const a = run(['pat', 'tap'], ['pat', 'tap'], { p: 5000 });
    expect(key(a, 'p')!.pace).toBeNull();
    expect(a.targets).toBeNull();
  });

  it('keeps every key and mistake on the timeline, in at most about 60 moments', () => {
    const words = Array(100).fill('cat');
    const a = run(words, words.map((w, i) => (i % 10 ? w : 'cst')), {}, 400);
    expect(a.timeline.length).toBeLessThanOrEqual(60);
    expect(a.timeline.reduce((sum, m) => sum + m.mistakes, 0)).toBe(10);
    const strokes = a.timeline.reduce((sum, m) => sum + (m.raw * 5 * (m.to - m.from)) / 60, 0);
    expect(strokes).toBeCloseTo(399);
  });
});

describe('exercises', () => {
  const targets: Targets = { basis: 'mistakes', keys: ['k'], pairs: ['ck'], words: ['clock'] };
  const options = { punctuation: false, typed: '' };
  const density = (words: string[]) => words.join('').split('k').length / words.join('').length;

  it('picks sentences much richer in the missed letter than the passages at large', () => {
    const paragraph = buildParagraph(targets, english, options);
    expect(paragraph.length).toBeGreaterThanOrEqual(35);
    expect(paragraph).toContain('clock');
    expect(density(paragraph)).toBeGreaterThan(density(english) * 1.5);
  });

  describe('with a word bank', () => {
    const plain = english.join(' ').toLowerCase().replace(/[^a-z ]/g, '');
    const share = (text: string, part: string) => (text.split(part).length - 1) / text.length;
    const make = (keys: string[], pairs: string[] = [], punctuation = false) =>
      buildParagraph({ basis: 'mistakes', keys, pairs, words: [] }, english, { punctuation, typed: '', bank }).join(' ');

    it.each([...'abcdefghijklmnopqrstuvwxyz'])('is full of %s when that is the weak key', (key) => {
      const text = make([key]);
      // "e" and "t" are everywhere already, so they cannot be multiplied as far as a "q".
      expect(share(text, key) / share(plain, key)).toBeGreaterThan('aeiotnrsh'.includes(key) ? 1.5 : 3);
    });

    it.each([['l', 'e'], ['e', 'l'], ['q', 'w', 't'], ['s', 'n', 'a'], ['z', 'e', 'r']])('serves every weak key, not only the first: %s %s', (...keys) => {
      const text = make(keys);
      for (const key of keys) expect(share(text, key) / share(plain, key), key).toBeGreaterThan(1.3);
    });

    it('serves weak pairs', () => {
      expect(share(make([], ['wh']), 'wh') / share(plain, 'wh')).toBeGreaterThan(3);
    });

    it('writes proper sentences without repeating its words', () => {
      const text = make(['l', 'e'], [], true);
      expect(text).toMatch(/^[A-Z].*[.?!]$/);
      expect(text).not.toMatch(/\ba [aeio]/);
      const words = text.toLowerCase().match(/[a-z]{4,}/g)!.filter((word) => word !== 'every');
      expect(new Set(words).size / words.length).toBeGreaterThan(0.9);
    });

    it('fills the drill with the weak keys too', () => {
      const drill = buildDrill({ basis: 'mistakes', keys: ['l', 'e'], pairs: [], words: [] }, english, { punctuation: false, typed: '', bank });
      expect(drill.filter((word) => /l/.test(word) || /e/.test(word)).length).toBe(30);
      expect(drill.filter((word) => word.includes('l')).length).toBeGreaterThan(15);
    });
  });

  it('moves on to other sentences once a paragraph has been typed', () => {
    const first = buildParagraph(targets, english, options);
    const second = buildParagraph(targets, english, { ...options, typed: first.join(' ') });
    expect(second.slice(0, 8)).not.toEqual(first.slice(0, 8));
  });

  it('drills the missed words without repeating one back to back', () => {
    const drill = buildDrill(targets, english, options);
    expect(drill).toHaveLength(30);
    expect(drill.filter((w) => w === 'clock').length).toBeGreaterThan(1);
    expect(drill.every((w, i) => w !== drill[i - 1])).toBe(true);
    expect(drill.every((w) => w.includes('k'))).toBe(true);
  });

  it('makes numbers for missed digits', () => {
    const drill = buildDrill({ basis: 'mistakes', keys: ['7'], pairs: [], words: ['cat'] }, english, options);
    expect(drill.some((w) => /^7\d7$/.test(w))).toBe(true);
  });
});
