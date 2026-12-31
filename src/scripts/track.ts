import type { TestConfig } from '../config/modes';
import type { Summary } from '../engine/Statistics';
import type { Keystroke } from '../engine/TypingEngine';

/** A page with its own text. The typing test asks it for words and tells it how each run went. */
export interface Track {
  kind: 'code' | 'daily' | 'lesson';
  /** The test the page opens with. */
  config: Partial<TestConfig>;
  take: (config: TestConfig) => string[];
  /** Keeps timed tests supplied. Left out when the text itself has an end. */
  more?: () => string[];
  /** Names the kind of run, for best scores and shared results. */
  label: (config: TestConfig) => string;
  /** Raw material for the exercises suggested after a run. */
  sentences: string[];
  split?: (sentence: string) => string[];
  finished?: (summary: Summary) => void;
  /** Told which character comes next, or nothing once the run is over. */
  next?: (character?: string) => void;
  /** Told about every key as it is typed. */
  typed?: (stroke: Keystroke) => void;
  /** Told how much of the text is behind the caret, from 0 to 1. */
  progress?: (share: number) => void;
  /** Wires up controls that only this page has. `reload` sets out the text again. */
  connect?: (reload: () => void) => void;
}
