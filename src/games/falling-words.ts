import { Combo } from './fx';
import { element, Letters, percent, pickWord, plural, shake, type StartGame } from './game';

interface Falling {
  letters: Letters;
  node: HTMLElement;
  /** From 0 at the top to 1 on the ground, so that a resized window changes nothing. */
  height: number;
  typed: number;
}

const WORDS_PER_LEVEL = 8;

export const start: StartGame = ({ field, words, hud, sound, over, fx }) => {
  const combo = new Combo();
  const sky = element('div', 'sky', field);
  const cannon = element('div', 'cannon', field);
  let falling: Falling[] = [];
  let target: Falling | undefined;
  let score = 0;
  let cleared = 0;
  let lives = 3;
  let keys = 0;
  let hits = 0;
  let untilNext = 0;
  const level = () => 1 + Math.floor(cleared / WORDS_PER_LEVEL);
  const show = () => hud([['score', String(score)], ['level', String(level())], ['combo', `\u00d7${combo.times}`], ['lives', String(lives)]]);

  function drop(): void {
    // No two words on screen share a first letter, so the first key always says which one is meant.
    const taken = falling.map((word) => word.letters.text[0]);
    const longest = Math.min(11, 4 + level());
    const text = pickWord(words, (word) => word.length <= longest && !taken.includes(word[0]));
    const node = element('span', 'falling', sky);
    const letters = new Letters(node, text);
    const room = Math.max(0, sky.clientWidth - node.offsetWidth);
    // Of a few places, take the one furthest from the words that are still near the top.
    const near = falling.filter((word) => word.height < 0.35).map((word) => word.node.offsetLeft + word.node.offsetWidth / 2);
    const places = Array.from({ length: 6 }, () => Math.random() * room);
    const distance = (x: number) => Math.min(...near.map((other) => Math.abs(other - x - node.offsetWidth / 2)), 1e6);
    node.style.left = `${places.sort((a, b) => distance(b) - distance(a))[0]}px`;
    falling.push({ letters, node, height: 0, typed: 0 });
  }

  function release(): void {
    if (!target) return;
    target.typed = 0;
    target.letters.mark(-1);
    target.node.removeAttribute('data-target');
    target = undefined;
  }

  show();
  return {
    press(character) {
      if (character === ' ') return;
      keys++;
      if (!target) {
        target = falling.filter((word) => word.letters.text[0] === character).sort((a, b) => b.height - a.height)[0];
        target?.node.setAttribute('data-target', '');
      }
      const ok = target?.letters.text[target.typed] === character;
      sound(ok);
      if (!target || !ok) {
        combo.drop();
        show();
        return shake(target?.letters.node ?? sky);
      }
      // Every right key is a shot from the ground.
      const spot = fx.at(target.node);
      const base = { x: sky.clientWidth / 2, y: sky.clientHeight };
      cannon.style.transform = `rotate(${Math.atan2(spot.x - base.x, base.y - spot.y)}rad)`;
      fx.beam(base, spot);
      fx.burst(spot, 4, 'accent', 0.5);
      hits++;
      target.letters.mark(++target.typed);
      if (target.typed < target.letters.text.length) return;
      const up = combo.hit();
      const points = target.typed * level() * combo.times;
      score += points;
      fx.burst(spot, 26);
      fx.ring(spot, 10, 70);
      fx.label(spot, `+${points}`);
      if (up) fx.label({ x: spot.x, y: spot.y + 34 }, `combo \u00d7${combo.times}`, 'fg', 22);
      cleared++;
      falling = falling.filter((word) => word !== target);
      const { node } = target;
      node.dataset.cleared = '';
      setTimeout(() => node.remove(), 220);
      target = undefined;
      show();
    },
    erase: release,
    frame(seconds) {
      untilNext -= seconds;
      if (untilNext <= 0 || !falling.length) {
        drop();
        untilNext = Math.max(0.8, 2.3 - level() * 0.16);
      }
      const speed = 0.075 + level() * 0.011;
      for (const word of [...falling]) {
        word.height += speed * seconds;
        word.node.style.transform = `translateY(${word.height * (sky.clientHeight - word.node.offsetHeight)}px)`;
        word.node.toggleAttribute('data-danger', word.height > 0.75);
        if (word.height < 1) continue;
        fx.burst(fx.at(word.node), 22, 'error');
        fx.jolt(12);
        combo.drop();
        if (word === target) release();
        falling = falling.filter((other) => other !== word);
        word.node.remove();
        lives--;
        show();
        if (!lives) return over(score, `${plural(cleared, 'word')} cleared, level ${level()}, ${percent(hits, keys)} of keys right.`);
      }
    },
  };
};
