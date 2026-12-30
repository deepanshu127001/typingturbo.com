import type { Targets } from './Analysis';
import { toWords } from './PassageSource';

export interface ExerciseOptions {
  punctuation: boolean;
  /** The text just typed. Its sentences are only reused when nothing else fits. */
  typed: string;
  /** How a sentence becomes words. Code brings its own, which keeps lines and symbols. */
  split?: (sentence: string) => string[];
}

const PARAGRAPH_WORDS = 35;
const DRILL_WORDS = 30;
const DRILL_VARIETY = 15;

/** Whole sentences, chosen because they are dense in the letters, pairs and words that went wrong. */
export function buildParagraph(targets: Targets, sentences: string[], options: ExerciseOptions, random = Math.random): string[] {
  const ranked = sentences
    .map((sentence) => {
      const words = splitter(options)(sentence);
      const text = words.join(' ').trim();
      return { words, score: (score(text, targets) / Math.max(1, text.length)) * (options.typed.includes(text) ? 0.1 : 1) };
    })
    .sort((a, b) => b.score - a.score);
  const paragraph: string[] = [];
  for (const { words } of ranked) {
    if (paragraph.length >= PARAGRAPH_WORDS) break;
    paragraph.push(...words);
  }
  return withDigits(paragraph, targets, random);
}

/** The missed words, mixed with other words that use the same letters. Each comes round about twice. */
export function buildDrill(targets: Targets, sentences: string[], options: ExerciseOptions, random = Math.random): string[] {
  const pool = [...new Set(sentences.flatMap((sentence) => splitter(options)(sentence).map((word) => word.trim())))];
  const related = pool
    .filter((word) => !targets.words.includes(word))
    .map((word) => ({ word, score: score(word, targets) / (word.length + 2) }))
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((entry) => entry.word);
  const chosen = [...targets.words, ...related].slice(0, DRILL_VARIETY);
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

function score(text: string, { keys, pairs, words }: Targets): number {
  const lower = text.toLowerCase();
  const count = (part: string) => lower.split(part).length - 1;
  let total = 0;
  // The worst key comes first and counts most.
  keys.forEach((key, i) => (total += count(key) * (keys.length - i)));
  for (const pair of pairs) total += count(pair) * 4;
  if (words.length) for (const word of text.split(' ')) if (words.includes(word)) total += 6;
  return total;
}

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
