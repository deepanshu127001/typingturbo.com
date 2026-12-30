import { summarise, type Summary } from './Statistics';

export type EngineState = 'idle' | 'ready' | 'running' | 'finished' | 'results';

export interface Word {
  target: string[];
  typed: string[];
  /** Set on the first word of a line of code: its line breaks and indentation, which are shown but never typed. */
  lead?: string;
}

export interface Keystroke {
  /** Milliseconds since the first keystroke. */
  t: number;
  /** The character produced, or "Backspace". */
  key: string;
  /** The character the passage wanted here. Undefined for extras and backspaces. */
  expected?: string;
  ok: boolean;
  word: number;
  position: number;
}

export interface EngineOptions {
  /** Test length for timed tests; null when the passage itself is the limit. */
  durationMs: number | null;
  /** Supplies more words for timed tests so the passage never runs out. */
  more?: () => string[];
  /** Whether typed letters may be deleted. Read on every edit; allowed when omitted. */
  canErase?: () => boolean;
}

export interface EngineEvents {
  start?: (at: number) => void;
  /** Letters of this word changed. */
  word?: (index: number) => void;
  /** The active word changed. */
  move?: (index: number) => void;
  append?: (words: Word[]) => void;
  key?: (stroke: Keystroke) => void;
  finish?: (summary: Summary) => void;
}

const MAX_EXTRA = 8;
const LOOKAHEAD = 40;

export const toLetters = (text: string): string[] => Array.from(text.normalize('NFC'));

/**
 * DOM-free typing engine. The caller reports the full text of the active word
 * after each input event; the engine works out what was typed or deleted. That
 * keeps it independent of keyboard layout, IME and mobile keyboards.
 */
export class TypingEngine {
  state: EngineState = 'idle';
  words: Word[] = [];
  index = 0;
  readonly log: Keystroke[] = [];
  private startedAt = 0;

  constructor(
    words: string[],
    private readonly options: EngineOptions,
    private readonly events: EngineEvents = {},
  ) {
    this.words = words.map(toWord);
    if (this.words.length) this.state = 'ready';
  }

  get active(): Word {
    return this.words[this.index];
  }

  private get canErase(): boolean {
    return this.options.canErase?.() ?? true;
  }

  /** `text` is everything typed for the active word; a space commits it. */
  input(text: string, now: number): void {
    if (!this.accepts(now)) return;
    const letters = toLetters(text);
    const space = letters.findIndex((c) => /\s/.test(c));
    if (space === -1) return this.edit(letters, now);
    this.edit(letters.slice(0, space), now);
    this.commit(now);
    const rest = letters.slice(space + 1).join('');
    if (rest.trim()) this.input(rest, now);
  }

  /** Backspace at the start of a word: reopen the previous one if it holds a mistake. */
  back(now: number, clear = false): boolean {
    if (!this.canErase || this.state !== 'running' || this.index === 0 || !this.accepts(now)) return false;
    const previous = this.words[this.index - 1];
    if (isExact(previous)) return false;
    this.index--;
    if (clear) previous.typed = [];
    this.record({ key: 'Backspace', ok: true, word: this.index, position: previous.typed.length }, now);
    this.events.word?.(this.index);
    this.events.move?.(this.index);
    return true;
  }

  finish(now: number): void {
    if (this.state !== 'running') return;
    this.state = 'finished';
    const elapsed = now - this.startedAt;
    const { durationMs } = this.options;
    const summary = summarise(this.words, this.index, this.log, durationMs === null ? elapsed : Math.min(elapsed, durationMs));
    this.events.finish?.(summary);
    this.state = 'results';
  }

  private accepts(now: number): boolean {
    if (this.state === 'ready') return true;
    if (this.state !== 'running') return false;
    const { durationMs } = this.options;
    if (durationMs !== null && now - this.startedAt >= durationMs) {
      this.finish(this.startedAt + durationMs);
      return false;
    }
    return true;
  }

  private edit(next: string[], now: number): void {
    const word = this.active;
    // Letters already typed are final; only what comes after them counts.
    if (!this.canErase) next = [...word.typed, ...next.slice(word.typed.length)];
    const limit = word.target.length + MAX_EXTRA;
    if (next.length > limit) next = next.slice(0, limit);

    let shared = 0;
    while (shared < next.length && shared < word.typed.length && next[shared] === word.typed[shared]) shared++;
    if (shared === next.length && shared === word.typed.length) return;

    if (word.typed.length > shared) {
      word.typed.length = shared;
      this.record({ key: 'Backspace', ok: true, word: this.index, position: shared }, now);
    }
    for (let i = shared; i < next.length; i++) {
      if (this.state === 'ready') this.begin(now);
      const expected = word.target[i];
      word.typed.push(next[i]);
      this.record({ key: next[i], expected, ok: next[i] === expected, word: this.index, position: i }, now);
    }
    this.events.word?.(this.index);

    const isLast = this.index === this.words.length - 1;
    // Without backspace a wrong last word can never become exact, so its length ends the test.
    const done = isExact(word) || (!this.canErase && word.typed.length >= word.target.length);
    if (isLast && !this.options.more && done) this.finish(now);
  }

  private commit(now: number): void {
    const word = this.active;
    // A space before anything is typed is almost always a slip; ignore it.
    if (this.state !== 'running' || word.typed.length === 0) return;
    this.record(
      { key: ' ', expected: ' ', ok: word.typed.length >= word.target.length, word: this.index, position: word.typed.length },
      now,
    );
    if (this.index === this.words.length - 1 && !this.options.more) return this.finish(now);

    this.index++;
    if (this.options.more && this.words.length - this.index < LOOKAHEAD) {
      const added = this.options.more().map(toWord);
      this.words.push(...added);
      this.events.append?.(added);
    }
    this.events.word?.(this.index - 1);
    this.events.move?.(this.index);
  }

  private begin(now: number): void {
    this.state = 'running';
    this.startedAt = now;
    this.events.start?.(now);
  }

  private record(stroke: Omit<Keystroke, 't'>, now: number): void {
    const entry = { ...stroke, t: now - this.startedAt };
    this.log.push(entry);
    this.events.key?.(entry);
  }
}

function toWord(text: string): Word {
  const lead = /^\n+ */.exec(text)?.[0];
  return lead ? { target: toLetters(text.slice(lead.length)), typed: [], lead } : { target: toLetters(text), typed: [] };
}

/** The text a word was made from. */
export const wordText = ({ lead = '', target }: Word): string => lead + target.join('');

function isExact({ target, typed }: Word): boolean {
  return target.length === typed.length && target.every((c, i) => c === typed[i]);
}
