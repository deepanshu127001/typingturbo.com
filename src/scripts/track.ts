import type { TestConfig } from '../config/modes';
import type { Summary } from '../engine/Statistics';

/** A page with its own text. The typing test asks it for words and tells it how each run went. */
export interface Track {
  kind: 'code' | 'daily';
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
  /** Wires up controls that only this page has. `reload` sets out the text again. */
  connect?: (reload: () => void) => void;
}
