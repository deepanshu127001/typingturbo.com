export type TestMode = 'time' | 'words' | 'custom';
export type Language = 'english' | 'spanish' | 'german';

export interface TestConfig {
  mode: TestMode;
  /** Seconds, used when mode is "time". */
  duration: number;
  /** Word count, used when mode is "words". */
  words: number;
  punctuation: boolean;
  numbers: boolean;
  language: Language;
  /** Whole sentences, or the most common words of the language in random order. */
  text: 'sentences' | 'common';
}

export const TIME_OPTIONS = [15, 30, 60, 120];
export const LONG_TIME_OPTIONS = [180, 300, 600, 900];
export const WORD_OPTIONS = [10, 25, 50, 100];
export const LONG_WORD_OPTIONS = [200, 500];
export const LANGUAGES: Language[] = ['english', 'spanish', 'german'];
/** How many words each list in data/words/common.json holds. */
export const COMMON_WORDS: Record<Language, number> = { english: 200, spanish: 100, german: 100 };

export const DURATION_LIMITS = { min: 5, max: 3600 };
export const WORD_LIMITS = { min: 5, max: 2000 };

export const DEFAULT_CONFIG: Readonly<TestConfig> = {
  mode: 'time',
  duration: 30,
  words: 25,
  punctuation: false,
  numbers: false,
  language: 'english',
  text: 'sentences',
};

export function clampInt(value: unknown, limits: { min: number; max: number }, fallback: number): number {
  const n = Math.round(Number(value));
  if (value === null || value === '' || !Number.isFinite(n)) return fallback;
  return Math.min(limits.max, Math.max(limits.min, n));
}

const CONFIG_KEYS = ['mode', 'duration', 'words', 'punctuation', 'numbers', 'language', 'text', 'race'];

/** A shared link decides the test; otherwise the last one used comes back. */
export function pickConfig(query: URLSearchParams, saved: string): TestConfig {
  return parseConfig(CONFIG_KEYS.some((key) => query.has(key)) ? query : new URLSearchParams(saved));
}

export function parseConfig(query: URLSearchParams): TestConfig {
  const mode = query.get('mode');
  const language = query.get('language') as Language;
  return {
    // A custom passage never travels in the URL, so mode=custom cannot be restored from one.
    mode: mode === 'words' ? 'words' : 'time',
    duration: clampInt(query.get('duration'), DURATION_LIMITS, DEFAULT_CONFIG.duration),
    words: clampInt(query.get('words'), WORD_LIMITS, DEFAULT_CONFIG.words),
    punctuation: query.get('punctuation') === '1',
    numbers: query.get('numbers') === '1',
    language: LANGUAGES.includes(language) ? language : DEFAULT_CONFIG.language,
    text: query.get('text') === 'common' ? 'common' : 'sentences',
  };
}

/** Writes only what differs from the defaults, so shared links stay short. */
export function writeConfig(config: TestConfig, query: URLSearchParams): void {
  const set = (key: string, value: string | false) => (value ? query.set(key, value) : query.delete(key));
  set('mode', config.mode === 'words' && 'words');
  set('duration', config.mode === 'time' && config.duration !== DEFAULT_CONFIG.duration && String(config.duration));
  set('words', config.mode === 'words' && config.words !== DEFAULT_CONFIG.words && String(config.words));
  set('punctuation', config.punctuation && '1');
  set('numbers', config.numbers && '1');
  set('language', config.language !== DEFAULT_CONFIG.language && config.language);
  set('text', config.text === 'common' && 'common');
}

/** A friend's challenge: the seed deals out the same text again, and wpm is the speed to beat. */
export interface Race {
  seed: number;
  wpm: number;
  /** The first test of a visit opens on a fixed sentence, so the text depends on this too. */
  opening: boolean;
}

export const writeRace = ({ seed, wpm, opening }: Race): string => `${seed.toString(36)}.${wpm}.${opening ? 1 : 0}`;

export function readRace(text: string | null): Race | undefined {
  const parts = /^([0-9a-z]{1,7})\.([1-9]\d{0,2})\.([01])$/.exec(text ?? '');
  if (!parts) return undefined;
  return { seed: parseInt(parts[1], 36), wpm: Number(parts[2]), opening: parts[3] === '1' };
}

export function formatDuration(seconds: number): string {
  if (seconds < 180 || seconds % 60) return String(seconds);
  return `${seconds / 60}m`;
}
