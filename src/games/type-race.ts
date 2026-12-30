import { toWords } from '../engine/PassageSource';
import { element, Letters, percent, pick, shake, type StartGame } from './game';

const CAR = '<svg viewBox="0 0 34 16" fill="currentColor"><path d="M2 11V8l6-1 5-5h9l5 5 5 1.500V11h-2a3.500 3.500 0 0 0-7 0H12a3.500 3.500 0 0 0-7 0Z"/><circle cx="8.500" cy="12" r="2.600"/><circle cx="26.500" cy="12" r="2.600"/></svg>';
const PLACES = ['first', 'second', 'third', 'fourth', 'fifth'];

export const start: StartGame = ({ field, sentences, best, clock, hud, sound, over, fx }) => {
  const first = pick(sentences);
  const text = [first, pick(sentences.filter((sentence) => sentence !== first))].flatMap((sentence) => toWords(sentence, false)).join(' ');
  const track = element('div', 'track', field);
  const lane = (name: string, own = false) => {
    const row = element('div', 'lane', track);
    row.toggleAttribute('data-own', own);
    element('span', '', row, name);
    const road = element('div', '', row);
    element('i', '', road);
    element('b', '', road).innerHTML = CAR;
    return road;
  };
  const you = lane('you', true);
  const rivals = [30, 50, 80].map((wpm) => ({ wpm, bar: lane(`${wpm} wpm`) }));
  if (best) rivals.push({ wpm: best, bar: lane(`your best, ${best}`) });
  const passage = new Letters(element('p', 'race-text', field), text);
  let typed = 0;
  let keys = 0;
  let startedAt: number | undefined;
  passage.mark(0);

  const minutes = () => (startedAt === undefined ? 0 : (clock() - startedAt) / 60_000);
  /** How far a steady runner has come, as a share of the passage. */
  const progress = (wpm: number) => Math.min(1, (wpm * 5 * minutes()) / text.length);
  const speed = () => (minutes() > 0 ? typed / 5 / minutes() : 0);
  const place = () => rivals.filter(({ wpm }) => progress(wpm) > typed / text.length).length;
  let ahead = 0;
  const show = () => hud([['wpm', String(Math.round(minutes() > 0.02 ? speed() : 0))], ['place', startedAt === undefined ? '\u2013' : `${place() + 1} of ${rivals.length + 1}`], ['to go', `${text.length - typed}`]]);
  show();

  return {
    press(character) {
      startedAt ??= clock();
      keys++;
      const ok = character === text[typed];
      sound(ok);
      if (!ok) return shake(passage.spans[typed]);
      typed++;
      if (character === ' ') fx.burst({ x: you.offsetLeft + (typed / text.length) * you.clientWidth, y: fx.at(you).y }, 6, 'accent', 0.5);
      passage.mark(typed);
      you.style.setProperty('--p', String(typed / text.length));
      // On a phone the text can be taller than the space it has.
      const { node, spans } = passage;
      if (typed < text.length) node.scrollTop = spans[typed].offsetTop - spans[typed].offsetHeight * 1.7;
      else over(Math.round(speed()), `You came ${PLACES[place()]} of ${rivals.length + 1}, with ${percent(typed, keys)} of keys right.`);
    },
    frame() {
      if (startedAt !== undefined && minutes() > 0.03) {
        const now = place();
        if (now < ahead) fx.label(fx.at(you), 'overtaken!', 'fg', 24);
        ahead = now;
      }
      for (const { wpm, bar } of rivals) bar.style.setProperty('--p', String(progress(wpm)));
      show();
    },
  };
};
