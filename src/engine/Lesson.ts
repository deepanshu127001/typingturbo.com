import { LESSONS, type Lesson } from '../config/lessons';

/** The word lists hold too few words made of the home row alone. */
const EARLY = 'a as ad all ask add sad lad dad fad fall lass lads asks adds dads falls salad flask salads flasks alas glad gas has had hall half hash dash gash flag flash glass shall slash lash gala sash'.split(' ');
const NAMES = 'Anna Ben Clara David Emma Frank Grace Hugo Ivy Jack Kate Leo Maria Noah Olive Paul Quinn Rosa Sam Tara Uma Victor Wendy Xavier Yusuf Zoe London Paris Tokyo Delhi Cairo Oslo Rome Lima Monday Friday April June'.split(' ');
// Phrases stay whole, so that quotes and brackets always close.
/** In every round, so that each new key is met at least twice. */
const CORE = `well-known|up-to-date|and/or|either/or|it's here|who's there?`.split('|');
const SYMBOLS = `don't stop|we're home|"yes"|"why not?"|really?|stop!|(maybe)|(see below)|half-price|note: read this|one; two; three|50% off|100% cotton|$5 each|$20 (cash)|#1 hit|R&D|salt & pepper|me@home.com|2*3|wait...|"hello," she said`.split('|');
const GROUPS = 12;
const WORDS = 26;

const SHIFTED: Record<string, string> = { '!': '1', '@': '2', '#': '3', $: '4', '%': '5', '^': '6', '&': '7', '*': '8', '(': '9', ')': '0', ':': ';', '"': "'", '?': '/', _: '-' };
/** Fingers from left to right, thumbs aside, with the keys each one takes. */
export const FINGERS: [string, string][] = [
  ['left little', '1qaz'], ['left ring', '2wsx'], ['left middle', '3edc'], ['left index', '45rtfgvb'],
  ['right index', '67yuhjnm'], ['right middle', '8ik,'], ['right ring', '9ol.'], ['right little', "0p;/-'"],
];

/** Which key makes a character, with which finger, and which Shift key is held if any. */
export function keyFor(character: string): { key: string; finger: string; shift?: 'left' | 'right' } | undefined {
  if (character === ' ') return { key: ' ', finger: 'thumb' };
  const key = SHIFTED[character] ?? character.toLowerCase();
  const finger = FINGERS.find(([, keys]) => keys.includes(key))?.[0];
  if (!finger) return undefined;
  return key === character ? { key, finger } : { key, finger, shift: finger.startsWith('left') ? 'right' : 'left' };
}

/** Everything learnt up to and including a lesson. */
export const learnt = (lesson: Lesson): string => LESSONS.slice(0, LESSONS.indexOf(lesson) + 1).map(({ keys }) => keys).join('');

/** First the new keys on their own, then words that use them and nothing not yet taught. */
export function lessonWords(lesson: Lesson, pool: string[], random: () => number = Math.random): string[] {
  const any = <T>(items: ArrayLike<T>): T => items[Math.floor(random() * items.length)];
  const known = new Set(learnt(lesson));
  const possible = [...new Set([...EARLY, ...pool])].filter((word) => [...word].every((c) => known.has(c)));
  const dealt = (items: string[], count: number): string[] => {
    const result: string[] = [];
    while (result.length < count) {
      const deck = [...items].sort((a, b) => (a < b ? -1 : 1));
      for (let i = deck.length - 1; i > 0; i--) {
        const j = Math.floor(random() * (i + 1));
        [deck[i], deck[j]] = [deck[j], deck[i]];
      }
      if (deck.length > 1 && deck[0] === result.at(-1)) deck.push(deck.shift()!);
      result.push(...deck);
    }
    return result.slice(0, count);
  };
  const long = possible.filter((word) => word.length > 2);

  if (lesson.kind === 'capitals') {
    const names = dealt(NAMES, 18);
    const words = dealt(long, 18);
    return names.flatMap((name, i) => [name, words[i]]);
  }
  if (lesson.kind === 'numbers') {
    const words = dealt(long, 14);
    const digits = () => String(1 + Math.floor(random() * 9)) + Array.from({ length: Math.floor(random() * 4) }, () => any(lesson.keys)).join('');
    return [...drills(lesson.keys, 10, any), ...words.flatMap((word) => [digits(), word])];
  }
  if (lesson.kind === 'symbols') return dealt([...CORE, ...dealt(SYMBOLS, 16)], 22).flatMap((phrase) => phrase.split(' '));

  const letters = [...lesson.keys].filter((c) => /[a-z]/.test(c));
  // Words with several of the new letters come first, so that common old ones do not crowd them out.
  const fresh = possible.filter((word) => letters.some((c) => word.includes(c)));
  const words = dealt(fresh, WORDS);
  if (lesson.keys.includes(',')) words.forEach((word, i) => (words[i] = word + (i === WORDS - 1 || i % 6 === 5 ? '.' : i % 3 === 1 ? ',' : '')));
  return [...drills(lesson.keys, GROUPS, any), ...words];
}

/** Groups such as "fjf" or "ghhg". Two different keys each, and every key gets its turn. */
function drills(keys: string, count: number, any: (items: string) => string): string[] {
  return Array.from({ length: count }, (_, i) => {
    const a = keys[i % keys.length];
    let b = a;
    while (b === a) b = any(keys);
    return i % 2 ? a + b + b + a : a + b + a;
  });
}
