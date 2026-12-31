/** One hard passage per calendar day, the same for everyone, worked out from the date alone. */
export const DAILY_SECONDS = 300;
export const SENTENCES_PER_DAY = 7;

export interface DailyResult {
  wpm: number;
  accuracy: number;
  /** Reached the end of the passage before the time ran out. */
  finished: boolean;
}

const DAY = 86_400_000;

/** The reader's own calendar day, such as "2027-01-05". */
export function dayKey(date: Date): string {
  const two = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`;
}

/** Whole days since 1970, counted on the calendar so that clock changes cannot shift it. */
export const dayNumber = (key: string): number => Math.round(Date.parse(`${key}T00:00:00Z`) / DAY);

export const shiftDay = (key: string, days: number): string => new Date((dayNumber(key) + days) * DAY).toISOString().slice(0, 10);

/** Every sentence is used once before any comes back; each round is dealt in a new order. */
export function dailySentences(key: string, pool: string[]): string[] {
  const day = dayNumber(key);
  const days = Math.floor(pool.length / SENTENCES_PER_DAY);
  const round = Math.floor(day / days);
  const slot = day - round * days;
  const random = seeded(round);
  const deck = [...pool];
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck.slice(slot * SENTENCES_PER_DAY, (slot + 1) * SENTENCES_PER_DAY);
}

/** Days in a row up to today. Today may still be open without breaking the run. */
export function streak(results: Record<string, DailyResult>, today: string): number {
  let day = results[today] ? today : shiftDay(today, -1);
  let count = 0;
  while (results[day]) {
    count++;
    day = shiftDay(day, -1);
  }
  return count;
}

/** mulberry32: small, and identical in every browser. */
export function seeded(seed: number): () => number {
  let state = seed | 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
