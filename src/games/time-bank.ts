import { element, Letters, percent, pickWord, shake, type StartGame } from './game';

const START = 15;
const LIMIT = 20;
const FINE = 0.5;

export const start: StartGame = ({ field, words, hud, sound, over, clock, fx }) => {
  const bar = element('i', '', element('div', 'bank', field));
  const current = element('p', 'big-word', field);
  const queue = element('p', 'queue', field);
  const paid = element('p', 'paid', field);
  let time = START;
  let cleared = 0;
  let typed = 0;
  let keys = 0;
  let hits = 0;
  let startedAt: number | undefined;
  const longest = () => Math.min(11, 5 + Math.floor(cleared / 6));
  const next = (avoid: string[]) => pickWord(words, (word) => word.length <= longest(), avoid);
  const upcoming = [next([])];
  while (upcoming.length < 4) upcoming.push(next(upcoming));
  let letters!: Letters;

  function deal(): void {
    current.classList.remove('enter');
    void current.offsetWidth;
    current.classList.add('enter');
    letters = new Letters(current, upcoming.shift()!);
    letters.mark((typed = 0));
    upcoming.push(next([letters.text, ...upcoming]));
    queue.textContent = upcoming.slice(0, 3).join('   ');
  }
  function show(): void {
    hud([['seconds', Math.max(0, time).toFixed(1)], ['words', String(cleared)]]);
    bar.style.transform = `scaleX(${Math.max(0, time) / LIMIT})`;
    bar.toggleAttribute('data-low', time < 5);
  }
  deal();
  show();

  return {
    press(character) {
      if (character === ' ') return;
      startedAt ??= clock();
      keys++;
      const ok = character === letters.text[typed];
      sound(ok);
      if (!ok) {
        time -= FINE;
        fx.label(fx.at(bar.parentElement!), `\u2212${FINE}s`, 'error', 24);
        return shake(current);
      }
      hits++;
      letters.mark(++typed);
      if (typed < letters.text.length) return;
      const pay = (0.4 + 0.35 * typed) * 0.97 ** cleared;
      time = Math.min(LIMIT, time + pay);
      cleared++;
      const spot = fx.at(current);
      const x = Math.min(spot.x, current.offsetLeft + letters.spans.at(-1)!.offsetLeft / 2 + 20);
      fx.burst({ x, y: spot.y }, 22);
      fx.label({ x, y: spot.y - 30 }, `+${pay.toFixed(1)}s`, 'accent', 24);
      fx.ring({ x: field.clientWidth * (time / LIMIT), y: fx.at(bar.parentElement!).y }, 4, 40);
      paid.textContent = `+${pay.toFixed(1)}s`;
      deal();
    },
    frame(seconds) {
      if (startedAt !== undefined) time -= seconds;
      show();
      if (time <= 0) over(cleared, `You lasted ${((clock() - startedAt!) / 1000).toFixed(0)} seconds, with ${percent(hits, keys)} of keys right.`);
    },
  };
};
