import { toWords } from '../engine/PassageSource';
import { element, Letters, percent, pick, shake, type StartGame } from './game';

const PLACES = ['first', 'second', 'third', 'fourth', 'fifth'];

export const start: StartGame = ({ field, sentences, best, clock, hud, sound, over }) => {
  const first = pick(sentences);
  const text = [first, pick(sentences.filter((sentence) => sentence !== first))].flatMap((sentence) => toWords(sentence, false)).join(' ');
  const track = element('div', 'track', field);
  const lane = (name: string, own = false) => {
    const row = element('div', 'lane', track);
    row.toggleAttribute('data-own', own);
    element('span', '', row, name);
    return element('i', '', element('div', '', row));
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
      passage.mark(typed);
      you.style.transform = `scaleX(${typed / text.length})`;
      // On a phone the text can be taller than the space it has.
      const { node, spans } = passage;
      if (typed < text.length) node.scrollTop = spans[typed].offsetTop - spans[typed].offsetHeight * 1.7;
      else over(Math.round(speed()), `You came ${PLACES[place()]} of ${rivals.length + 1}, with ${percent(typed, keys)} of keys right.`);
    },
    frame() {
      for (const { wpm, bar } of rivals) bar.style.transform = `scaleX(${progress(wpm)})`;
      show();
    },
  };
};
