export interface PassageOptions {
  punctuation: boolean;
  numbers: boolean;
}

const NUMBER_EVERY = 6;

/** Passages are stored fully punctuated; the plain variant is derived from them. */
export function toWords(sentence: string, punctuation: boolean): string[] {
  const text = punctuation ? sentence : sentence.toLowerCase().replace(/[^\p{L}\p{M}\p{N}\s-]/gu, '');
  return text.split(/\s+/).filter(Boolean);
}

/** Endless words from a shuffled deck of sentences: nothing repeats until the deck is used up. */
export class PassageSource {
  private deck: string[] = [];

  constructor(
    private readonly sentences: string[],
    private readonly options: PassageOptions,
    /** Put the first stored sentence first, so the page opens on the words it was rendered with. */
    private leadWithFirst = false,
    private readonly random: () => number = Math.random,
  ) {}

  take(minimum: number): string[] {
    const words: string[] = [];
    while (words.length < minimum) words.push(...this.decorate(toWords(this.nextSentence(), this.options.punctuation)));
    return words;
  }

  private nextSentence(): string {
    if (!this.deck.length) {
      this.deck = [...this.sentences];
      for (let i = this.deck.length - 1; i > 0; i--) {
        const j = Math.floor(this.random() * (i + 1));
        [this.deck[i], this.deck[j]] = [this.deck[j], this.deck[i]];
      }
      if (this.leadWithFirst) {
        this.deck = [...this.deck.filter((s) => s !== this.sentences[0]), this.sentences[0]];
        this.leadWithFirst = false;
      }
    }
    return this.deck.pop()!;
  }

  private decorate(words: string[]): string[] {
    if (!this.options.numbers) return words;
    return words.flatMap((word) =>
      this.random() < 1 / NUMBER_EVERY
        ? [String(Math.floor(this.random() * 10 ** (1 + Math.floor(this.random() * 4)))), word]
        : [word],
    );
  }
}

/**
 * Common words in random order, grouped into sentence-shaped runs so that the
 * punctuation option has something to show. No word returns until all have been used.
 */
export function commonSentences(words: string[], random: () => number = Math.random): string[] {
  const deck = [...words];
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  const sentences: string[] = [];
  while (deck.length) {
    const run = deck.splice(0, 6 + Math.floor(random() * 6));
    run[0] = run[0][0].toUpperCase() + run[0].slice(1);
    if (run.length > 6) run[3] += ',';
    sentences.push(run.join(' ') + (random() < 0.15 ? '?' : '.'));
  }
  return sentences;
}
