import { Combo } from './fx';
import { element, pick, shake, type StartGame } from './game';

const ROWS = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'];
const SECONDS = 45;

export const start: StartGame = ({ field, hud, sound, over, clock, fx }) => {
  const combo = new Combo();
  const board = element('div', 'keyboard reflex', field);
  const keys = new Map<string, HTMLElement>();
  ROWS.forEach((row, i) => {
    const line = element('div', '', board);
    line.style.paddingLeft = `calc(var(--key) * ${[0, 0.28, 0.75][i]})`;
    for (const letter of row) keys.set(letter, element('span', 'key', line, letter));
  });
  const reaction = element('p', 'reaction', field, 'press the lit key');
  const times = new Map<string, number[]>();
  let lit = '';
  let litAt = 0;
  let hits = 0;
  let misses = 0;

  function light(): void {
    const elapsed = clock() / 1000;
    const letters = elapsed < SECONDS / 3 ? ROWS[1] : elapsed < (SECONDS * 2) / 3 ? ROWS[1] + ROWS[0] : ROWS.join('');
    keys.get(lit)?.removeAttribute('data-lit');
    lit = pick([...letters].filter((letter) => letter !== lit));
    keys.get(lit)!.setAttribute('data-lit', '');
    litAt = clock();
  }
  const show = () => hud([['seconds', String(Math.max(0, Math.ceil(SECONDS - clock() / 1000)))], ['keys', String(hits)], ['misses', String(misses)]]);
  light();
  show();

  return {
    press(character) {
      if (character === ' ') return;
      const ok = character === lit;
      sound(ok);
      if (!ok) {
        misses++;
        combo.drop();
        const wrong = keys.get(character);
        if (wrong) shake(wrong);
        return;
      }
      const took = clock() - litAt;
      times.set(lit, [...(times.get(lit) ?? []), took]);
      reaction.textContent = `${Math.round(took)} ms`;
      hits++;
      const spot = fx.at(keys.get(lit)!);
      fx.burst(spot, 14);
      fx.ring(spot, 18, took < 450 ? 90 : 50);
      if (took < 450) fx.label(spot, 'fast', 'fg', 18);
      combo.hit();
      if (combo.count % 10 === 0) fx.label({ x: board.clientWidth / 2, y: board.offsetTop - 6 }, `${combo.count} in a row`, 'accent', 28);
      light();
    },
    frame() {
      show();
      if (clock() < SECONDS * 1000) return;
      const mean = (values: number[]) => values.reduce((a, b) => a + b, 0) / values.length;
      const slowest = [...times].map(([letter, taken]) => [letter, mean(taken)] as const).sort((a, b) => b[1] - a[1])[0];
      const note = slowest ? `${Math.round(mean([...times.values()].flat()))} ms on average. Slowest key: ${slowest[0].toUpperCase()}, at ${Math.round(slowest[1])} ms. ${misses === 1 ? '1 miss' : `${misses} misses`}.` : 'No keys pressed this time.';
      over(hits, note);
    },
  };
};
