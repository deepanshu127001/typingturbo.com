import type { Targets } from './Analysis';
import { toWords } from './PassageSource';

export interface ExerciseOptions {
  punctuation: boolean;
  /** The text just typed. Its sentences are only reused when nothing else fits. */
  typed: string;
  /** How a sentence becomes words. Code brings its own, which keeps lines and symbols. */
  split?: (sentence: string) => string[];
  /** Lets new sentences be written around the targets. English prose only. */
  bank?: WordBank;
}

/** Words to build new sentences from, by the part they play. */
export interface WordBank {
  adjectives: string[];
  nouns: string[];
  verbs: string[];
  places: string[];
  adverbs: string[];
}

const PARAGRAPH_WORDS = 40;
const DRILL_WORDS = 30;
const DRILL_VARIETY = 15;
/** Sentences written afresh for each place in the paragraph; the best one is kept. */
const DRAFTS = 50;
/** Random words looked at for each gap in a draft. Fewer gives more variety, more gives denser sentences. */
const CHOICES = 22;
const PATTERNS = [
  'the A N V the A N',
  'the A N V a A N P',
  'P, the A N V the A N',
  'D, the N V every A N P',
  'every A N D V the A N',
  'her A N and his A N D V the N',
  'a A N, a A N and a A N V the N',
];
/** Words nobody notices twice. */
const COMMON = new Set('a an the and every her his at in on by to of for with without over under up it is was'.split(' '));
const PARTS = { A: 'adjectives', N: 'nouns', V: 'verbs', P: 'places', D: 'adverbs' } as const;

/** A letter, pair or word to practise, and how much it still needs. */
interface Goal {
  text: string;
  weight: number;
  /** Its usual share of all characters. */
  usual: number;
}

const count = (text: string, part: string): number => text.split(part).length - 1;

/** The worst comes first and weighs most, but the others stay close behind so that none is left out. */
function goalsFor({ keys, pairs }: Targets, corpus: string): Goal[] {
  const usual = (text: string) => Math.max(count(corpus, text), 0.5) / Math.max(1, corpus.length);
  return [
    ...keys.map((text, i) => ({ text, weight: 1 - i * 0.12, usual: usual(text) })),
    ...pairs.map((text, i) => ({ text, weight: 0.6 - i * 0.1, usual: usual(text) })),
  ];
}

/**
 * How much a text gives each goal for its length. A letter as common as "e" is
 * measured against its usual share, or it would drown out an "l" or a "q".
 */
const richness = (text: string, goals: Goal[]): number =>
  goals.reduce((sum, { text: part, weight, usual }) => sum + (weight * count(text, part)) / Math.sqrt(usual), 0) / (text.length + 1);

/** The same goals, with less weight on what the text so far already holds plenty of. */
const remaining = (goals: Goal[], text: string): Goal[] =>
  goals.map((goal) => ({ ...goal, weight: goal.weight / (0.4 + count(text, goal.text) / Math.max(1, text.length) / goal.usual) }));

/**
 * A paragraph dense in the letters and pairs that went wrong. Each sentence is the
 * richest of the stored ones and, where there is a word bank, of a batch written
 * for the purpose. What is still short after one sentence counts for more in the next.
 */
export function buildParagraph(targets: Targets, sentences: string[], options: ExerciseOptions, random = Math.random): string[] {
  const split = splitter(options);
  const stored = sentences.map((sentence) => {
    const words = split(sentence);
    const text = words.join(' ').trim();
    return { words, text, stale: options.typed.includes(text) };
  });
  const goals = goalsFor(targets, stored.map(({ text }) => text).join(' ').toLowerCase());
  const missed = new Set(targets.words);
  const paragraph: string[] = [];
  const used = new Set<string>();
  while (paragraph.length < PARAGRAPH_WORDS) {
    const needs = remaining(goals, paragraph.join(' ').toLowerCase());
    const score = (text: string, words: string[]) => {
      const lower = text.toLowerCase();
      const helped = words.filter((word) => missed.has(word.trim()) && !used.has(word.trim())).length;
      return (richness(lower, needs) || (helped ? 0.01 : 0)) * (1 + helped * 0.8);
    };
    const candidates = stored
      .filter(({ text }) => !used.has(text))
      .map((entry) => ({ ...entry, score: score(entry.text, entry.words) * (entry.stale ? 0.1 : 1) }));
    if (options.bank && needs.length) {
      for (let i = 0; i < DRAFTS; i++) {
        const words = split(write(options.bank, needs, used, random));
        const text = words.join(' ');
        candidates.push({ words, text, stale: false, score: score(text, words) });
      }
    }
    if (!candidates.length) break;
    const best = candidates.reduce((a, b) => (b.score > a.score ? b : a));
    paragraph.push(...best.words);
    used.add(best.text);
    // Words that stand out should not come back in the next sentence.
    for (const word of best.words) if (!COMMON.has(bare(word))) used.add(bare(word));
  }
  return withDigits(paragraph, targets, random);
}

const bare = (word: string): string => word.trim().toLowerCase().replace(/[^\p{L}]/gu, '');

/** Fills a sentence pattern with words that suit the goals. */
function write(bank: WordBank, goals: Goal[], used: Set<string>, random: () => number): string {
  const any = <T>(items: T[]): T => items[Math.floor(random() * items.length)];
  const taken = new Set(used);
  const filled = any(PATTERNS).replace(/[ANVPD]/g, (slot) => {
    const words = bank[PARTS[slot as keyof typeof PARTS]];
    let best = '';
    let most = -1;
    for (let i = 0; i < CHOICES; i++) {
      const word = any(words);
      const score = word.split(' ').some((part) => taken.has(part)) ? -0.5 : richness(word, goals);
      if (score > most) [best, most] = [word, score];
    }
    for (const part of best.split(' ')) if (!COMMON.has(part)) taken.add(part);
    return best;
  });
  const sentence = filled.replace(/\ba (?=[aeio]|u(?!ni|se))/g, 'an ');
  return `${sentence[0].toUpperCase()}${sentence.slice(1)}.`;
}

/** The missed words, mixed with other words that use the same letters. Each comes round about twice. */
export function buildDrill(targets: Targets, sentences: string[], options: ExerciseOptions, random = Math.random): string[] {
  const words = sentences.flatMap((sentence) => splitter(options)(sentence).map((word) => word.trim()));
  const { bank } = options;
  const pool = [...new Set([...words, ...(bank ? [...bank.adjectives, ...bank.nouns, ...bank.verbs, ...bank.adverbs] : [])])];
  const goals = goalsFor(targets, words.join(' ').toLowerCase());
  const chosen = [...targets.words];
  while (chosen.length < DRILL_VARIETY) {
    const needs = remaining(goals, chosen.join(' ').toLowerCase());
    let best = '';
    let most = 0;
    for (const word of pool) {
      if (chosen.includes(word)) continue;
      const score = richness(`${word.toLowerCase()} `, needs);
      if (score > most) [best, most] = [word, score];
    }
    if (!best) break;
    chosen.push(best);
  }
  if (!chosen.length) return [];
  const drill: string[] = [];
  while (drill.length < DRILL_WORDS) {
    const round = shuffle(chosen, random);
    if (round.length > 1 && round[0] === drill.at(-1)) round.push(round.shift()!);
    drill.push(...round);
  }
  return withDigits(drill.slice(0, DRILL_WORDS), targets, random);
}

const splitter = ({ split, punctuation }: ExerciseOptions) => split ?? ((sentence: string) => toWords(sentence, punctuation));

/** Stored passages hold no numbers, so missed digits need some made for them. */
function withDigits(words: string[], { keys }: Targets, random: () => number): string[] {
  const digits = keys.filter((key) => /^\d$/.test(key));
  if (!digits.length) return words;
  const any = (from: string[]) => from[Math.floor(random() * from.length)];
  return words.flatMap((word, i) => (i % 4 === 3 ? [word, any(digits) + Math.floor(random() * 10) + any(digits)] : [word]));
}

function shuffle<T>(items: T[], random: () => number): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}
