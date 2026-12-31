import { afterEach, describe, expect, it, vi } from 'vitest';
import { seeded } from '../src/engine/Daily';
import { COMMON_WORDS, DEFAULT_CONFIG, LANGUAGES, parseConfig, pickConfig, readRace, writeRace, writeConfig } from '../src/config/modes';
import { cleanSettings } from '../src/config/settings';
import common from '../src/data/words/common.json';
import { commonSentences, PassageSource, toWords } from '../src/engine/PassageSource';
import type { Summary } from '../src/engine/Statistics';
import { Timer } from '../src/engine/Timer';
import { TypingEngine } from '../src/engine/TypingEngine';

function setup(words: string[], durationMs: number | null = null, more?: () => string[]) {
  let summary: Summary | undefined;
  const engine = new TypingEngine(words, { durationMs, more }, { finish: (s) => (summary = s) });
  return { engine, result: () => summary };
}

describe('TypingEngine', () => {
  it('starts on the first real character, not on a space', () => {
    const { engine } = setup(['cat', 'dog']);
    engine.input(' ', 0);
    expect(engine.state).toBe('ready');
    engine.input('c', 10);
    expect(engine.state).toBe('running');
  });

  it('scores a perfect run with the documented formulas', () => {
    const { engine, result } = setup(['cat', 'dog']);
    ['c', 'ca', 'cat', 'cat ', 'd', 'do', 'dog'].forEach((text, i) => engine.input(text, i * 1000));
    expect(engine.state).toBe('results');
    expect(result()).toMatchObject({ correct: 7, incorrect: 0, accuracy: 100, durationMs: 6000, keystrokes: 7 });
    expect(result()!.wpm).toBeCloseTo(7 / 5 / 0.1);
    expect(result()!.raw).toBeCloseTo(7 / 5 / 0.1);
  });

  it('separates corrected mistakes from final ones', () => {
    const { engine, result } = setup(['cat', 'dog']);
    for (const text of ['c', 'cx', 'c', 'ca', 'cat', 'cat ', 'd', 'dx', 'dxg', 'dxg ']) engine.input(text, 100);
    expect(result()).toMatchObject({ corrected: 1, incorrect: 1, extra: 0, missed: 0 });
    // 9 attempts (c x a t space d x g space), 2 of them wrong
    expect(result()!.accuracy).toBeCloseTo((7 / 9) * 100);
  });

  it('counts extra and missed characters, and does not credit an early space', () => {
    const { engine, result } = setup(['cat', 'dog', 'end']);
    for (const text of ['c', 'c ', 'dogs', 'dogs ', 'end']) engine.input(text, 100);
    expect(result()).toMatchObject({ missed: 2, extra: 1, correct: 1 + 3 + 1 + 3 });
  });

  it('caps runaway extra characters', () => {
    const { engine } = setup(['a', 'b']);
    engine.input('a'.repeat(50), 0);
    expect(engine.words[0].typed).toHaveLength(9);
  });

  it('reopens a previous word only when it holds a mistake', () => {
    const { engine } = setup(['cat', 'dog', 'end']);
    engine.input('cat ', 0);
    expect(engine.back(1)).toBe(false);
    engine.input('dig ', 2);
    expect(engine.back(3)).toBe(true);
    expect(engine.active.typed.join('')).toBe('dig');
  });

  it('keeps every mistake when erasing is off', () => {
    let summary: Summary | undefined;
    const engine = new TypingEngine(['cat', 'dog'], { durationMs: null, canErase: () => false }, { finish: (s) => (summary = s) });
    for (const text of ['c', 'cx', 'c', '', 'ca']) engine.input(text, 100);
    expect(engine.active.typed.join('')).toBe('cx');
    engine.input('cxt ', 200);
    expect(engine.back(300)).toBe(false);
    expect(engine.index).toBe(1);
    engine.input('dox', 400); // a wrong last word still ends the test
    expect(summary).toMatchObject({ corrected: 0, incorrect: 2 });
    expect(engine.log.some((stroke) => stroke.key === 'Backspace')).toBe(false);
  });

  it('ends timed tests on the deadline and rejects late input', () => {
    const { engine, result } = setup(['cat', 'dog'], 1000, () => ['more']);
    engine.input('c', 0);
    engine.input('ca', 1500);
    expect(engine.state).toBe('results');
    expect(result()).toMatchObject({ durationMs: 1000, correct: 1 });
  });

  it('never runs out of words in a timed test', () => {
    const { engine } = setup(['a'], 60000, () => Array(50).fill('b'));
    engine.input('a ', 0);
    expect(engine.words.length).toBe(51);
    expect(engine.state).toBe('running');
  });

  it('treats composed and decomposed Unicode as the same letter', () => {
    const { engine, result } = setup(['caf\u00e9']);
    engine.input('cafe\u0301', 0);
    expect(result()).toMatchObject({ correct: 4, incorrect: 0 });
  });
});

describe('Timer', () => {
  afterEach(() => vi.useRealTimers());

  it('does not drift when callbacks run late', () => {
    vi.useFakeTimers();
    let clock = 0;
    const ticks: number[] = [];
    const end = vi.fn();
    const timer = new Timer(3000, (s) => ticks.push(s), end, () => clock);
    timer.start(0);
    const advance = (ms: number) => { clock += ms; vi.advanceTimersByTime(ms); };
    advance(1000);
    clock += 400; // the main thread stalls, so the next callback runs 400 ms late
    advance(1000);
    expect(ticks).toEqual([1, 2]);
    expect(end).not.toHaveBeenCalled();
    advance(600); // the lost 400 ms are taken off the next wait
    expect(end).toHaveBeenCalledTimes(1);
    expect(clock).toBe(3000);
  });
});

describe('passages', () => {
  it('strips punctuation and case only when asked', () => {
    expect(toWords('Wait: the Sea, again.', false)).toEqual(['wait', 'the', 'sea', 'again']);
    expect(toWords('Wait: the Sea, again.', true)).toEqual(['Wait:', 'the', 'Sea,', 'again.']);
  });

  it('opens on the first sentence and does not repeat until the deck is empty', () => {
    const source = new PassageSource(['one', 'two', 'three'], { punctuation: false, numbers: false }, true);
    const words = source.take(3);
    expect(words[0]).toBe('one');
    expect(new Set(words).size).toBe(3);
  });
});

describe('common words', () => {
  it('has the advertised number of different words in every language', () => {
    for (const language of LANGUAGES) expect(new Set(common[language]).size, language).toBe(COMMON_WORDS[language]);
  });

  it('uses each word exactly once per round, with or without punctuation', () => {
    const sentences = commonSentences(common.english);
    expect(sentences.flatMap((s) => toWords(s, false)).sort()).toEqual([...common.english].sort());
    expect(sentences.every((s) => /^\p{Lu}.*[.?]$/u.test(s))).toBe(true);
  });
});

describe('saved data', () => {
  it('drops unknown, mistyped and out-of-range settings', () => {
    const good = { sound: true, soundProfile: 'bubbles', volume: 40, backspace: false };
    expect(cleanSettings({ ...good, font: 'Comic Sans', fontSize: 900, liveStats: 'yes', toString: 1, gone: true })).toEqual(good);
    for (const broken of [null, undefined, 'x', 7]) expect(cleanSettings(broken)).toEqual({});
  });

  it('prefers a shared link over the last test used', () => {
    expect(pickConfig(new URLSearchParams('theme=solo'), 'duration=60')).toMatchObject({ mode: 'time', duration: 60 });
    expect(pickConfig(new URLSearchParams('mode=words&words=10'), 'duration=60')).toMatchObject({ mode: 'words', words: 10, duration: 30 });
  });
});

describe('challenge links', () => {
  it('deal the same text to a friend, however far they get', () => {
    const race = { seed: 3_987_654_321, wpm: 62, opening: true };
    expect(readRace(writeRace(race))).toEqual(race);
    const deal = (seed: number) => new PassageSource(['One a.', 'Two b.', 'Three c.', 'Four d.', 'Five e.'], { punctuation: false, numbers: true }, true, seeded(seed)).take(60);
    expect(deal(race.seed)).toEqual(deal(readRace(writeRace(race))!.seed));
    expect(deal(1)).not.toEqual(deal(2));
  });

  it('ignores broken ones, and never mixes them with the last test used', () => {
    for (const broken of [null, '', 'x', 'a.0.1', 'a.62.2', '<b>.62.1', 'a.6200.1']) expect(readRace(broken)).toBeUndefined();
    expect(pickConfig(new URLSearchParams('race=a.62.1'), 'duration=60').duration).toBe(30);
  });
});

describe('URL configuration', () => {
  it('round-trips and ignores nonsense', () => {
    const config = { ...DEFAULT_CONFIG, mode: 'words' as const, words: 50, punctuation: true, text: 'common' as const };
    const query = new URLSearchParams();
    writeConfig(config, query);
    expect(parseConfig(query)).toEqual(config);
    expect(parseConfig(new URLSearchParams('mode=x&duration=abc&language=klingon'))).toEqual(DEFAULT_CONFIG);
    expect(parseConfig(new URLSearchParams('duration=999999')).duration).toBe(3600);
  });
});
