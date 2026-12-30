import type { Effects } from './fx';

/** What a game may use. The harness in play.ts owns input, pausing, scores and the screens around the game. */
export interface Table {
  /** Empty when the game starts. Everything the game draws goes in here. */
  field: HTMLElement;
  /** Lower-case words of plain letters, three to eleven long. */
  words: string[];
  sentences: string[];
  /** Best score so far, 0 if there is none. */
  best: number;
  /** Milliseconds of play, without pauses. */
  clock: () => number;
  /** The figures above the game. */
  hud: (figures: [label: string, value: string][]) => void;
  /** Key sound for a right or a wrong key. */
  sound: (ok: boolean) => void;
  over: (score: number, note: string) => void;
  /** Particles, rings and labels over the field. */
  fx: Effects;
}

export interface Game {
  /** One typed character, in lower case. */
  press: (character: string) => void;
  erase?: () => void;
  /** Called on every animation frame with the seconds since the last one. */
  frame?: (seconds: number) => void;
}

export type StartGame = (table: Table) => Game;

export const pick = <T>(items: T[]): T => items[Math.floor(Math.random() * items.length)];

/** A random word that suits the test, avoiding the ones given. */
export function pickWord(words: string[], suits: (word: string) => boolean, avoid: string[] = []): string {
  const fitting = words.filter((word) => suits(word) && !avoid.includes(word));
  return pick(fitting.length ? fitting : words);
}

export function element(tag: string, className: string, parent: HTMLElement, text = ''): HTMLElement {
  const node = document.createElement(tag);
  node.className = className;
  node.textContent = text;
  parent.append(node);
  return node;
}

/** Text whose letters light up as they are typed. */
export class Letters {
  readonly spans: HTMLElement[];
  constructor(
    readonly node: HTMLElement,
    readonly text: string,
  ) {
    node.textContent = '';
    this.spans = Array.from(text, (letter) => element('span', '', node, letter));
  }
  mark(typed: number): void {
    this.spans.forEach((span, i) => {
      const state = i < typed ? 'ok' : i === typed ? 'next' : '';
      if (span.className !== state) span.className = state;
    });
  }
}

/** Restarts a short CSS animation that shows a wrong key. */
export function shake(node: HTMLElement): void {
  node.classList.remove('wrong');
  void node.offsetWidth;
  node.classList.add('wrong');
}

export const percent = (part: number, whole: number): string => `${whole ? Math.floor((part / whole) * 100) : 100}%`;
export const plural = (count: number, noun: string): string => `${count} ${noun}${count === 1 ? '' : 's'}`;
