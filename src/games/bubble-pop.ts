import { element, Letters, percent, pickWord, plural, shake, type StartGame } from './game';
import { Combo } from './fx';

type Kind = 'plain' | 'frost' | 'blast';
interface Bubble {
  node: HTMLElement;
  letters: Letters;
  kind: Kind;
  x: number;
  y: number;
  vx: number;
  r: number;
  typed: number;
  /** Seconds since it appeared, which also drives its sway. */
  age: number;
}

const WORDS_PER_LEVEL = 8;
const FROST_SECONDS = 5;
/** How near another bubble must be for a pop to spread to it. */
const REACH = 22;
/** Bubbles this close drift together, which is what builds the clusters. */
const PULL = 130;

export const start: StartGame = ({ field, words, hud, sound, over, fx }) => {
  const tank = element('div', 'tank', field);
  const combo = new Combo();
  let bubbles: Bubble[] = [];
  let target: Bubble | undefined;
  let score = 0;
  let popped = 0;
  let typedWords = 0;
  let bestChain = 1;
  let lives = 3;
  let keys = 0;
  let hits = 0;
  let untilNext = 0;
  let frost = 0;
  let sinceSpecial = 0;
  const level = () => 1 + Math.floor(typedWords / WORDS_PER_LEVEL);
  const show = () => hud([['score', String(score)], ['level', String(level())], ['combo', `\u00d7${combo.times}`], ['lives', String(lives)]]);

  function blow(): void {
    const taken = bubbles.map((bubble) => bubble.letters.text[0]);
    const longest = Math.min(9, 3 + level());
    const text = pickWord(words, (word) => word.length <= longest && !taken.includes(word[0]));
    if (taken.includes(text[0])) return; // every first letter is in use
    const kind: Kind = ++sinceSpecial > 6 ? (Math.random() < 0.5 ? 'frost' : 'blast') : 'plain';
    if (kind !== 'plain') sinceSpecial = 0;
    const node = element('div', 'bubble', tank);
    node.dataset.kind = kind;
    const letters = new Letters(element('span', '', node), text);
    const r = Math.max(Math.min(46, tank.clientWidth / 9), letters.node.offsetWidth / 2 + 16);
    node.style.width = node.style.height = `${r * 2}px`;
    // Most bubbles rise beside the last one, so that groups form.
    const last = bubbles.at(-1);
    const beside = last && Math.random() < 0.7 ? last.x + (Math.random() < 0.5 ? -1 : 1) * (last.r + r) : NaN;
    const x = beside > r && beside < tank.clientWidth - r ? beside : r + Math.random() * Math.max(0, tank.clientWidth - 2 * r);
    const bubble: Bubble = { node, letters, kind, r, x, y: tank.clientHeight + r, vx: 0, typed: 0, age: Math.random() * 6 };
    bubbles.push(bubble);
    // Clicking or tapping a bubble aims at it.
    node.addEventListener('pointerdown', () => {
      if (!bubbles.includes(bubble)) return;
      release();
      aim(bubble);
    });
  }

  function aim(bubble: Bubble | undefined): void {
    target = bubble;
    bubble?.node.setAttribute('data-target', '');
  }
  function release(): void {
    if (!target) return;
    target.typed = 0;
    target.letters.mark(-1);
    target.node.removeAttribute('data-target');
    target = undefined;
  }

  function remove(bubble: Bubble): void {
    bubbles = bubbles.filter((other) => other !== bubble);
    if (bubble === target) release();
    bubble.node.dataset.popped = '';
    setTimeout(() => bubble.node.remove(), 180);
  }

  /** Pops a bubble, then everything it touches, one step after another. */
  function pop(first: Bubble): void {
    let wave = [first];
    let chain = 0;
    const seen = new Set(wave);
    const times = combo.times;
    while (wave.length) {
      const next: Bubble[] = [];
      for (const bubble of wave) {
        chain++;
        popped++;
        const points = bubble.letters.text.length * chain * times;
        score += points;
        remove(bubble);
        const spot = { x: bubble.x, y: bubble.y };
        const blast = bubble.kind === 'blast';
        setTimeout(() => {
          fx.burst(spot, blast ? 40 : 18, 'accent', blast ? 1.8 : 1);
          fx.ring(spot, bubble.r, bubble.r * (blast ? 3.4 : 1.7));
          fx.label(spot, `+${points}`, 'accent', 18 + chain * 3);
        }, (chain - 1) * 70);
        if (bubble.kind === 'frost') {
          frost = FROST_SECONDS;
          fx.label({ x: tank.clientWidth / 2, y: tank.clientHeight / 2 }, 'slow motion', 'fg', 30);
        }
        const reach = blast ? bubble.r * 1.8 : REACH;
        for (const other of bubbles) {
          if (seen.has(other) || Math.hypot(other.x - bubble.x, other.y - bubble.y) > bubble.r + other.r + reach) continue;
          seen.add(other);
          next.push(other);
        }
      }
      wave = next;
    }
    bestChain = Math.max(bestChain, chain);
    if (chain > 1) {
      fx.label({ x: first.x, y: first.y - first.r - 10 }, `chain of ${chain}`, 'fg', 24);
      fx.jolt(3 + chain);
    }
  }

  for (const height of [0.45, 0.62, 0.8]) {
    blow();
    bubbles.at(-1)!.y = tank.clientHeight * height;
  }
  show();
  return {
    press(character) {
      if (character === ' ') return;
      keys++;
      if (!target) aim(bubbles.filter((bubble) => bubble.letters.text[0] === character).sort((a, b) => a.y - b.y)[0]);
      const ok = target?.letters.text[target.typed] === character;
      sound(ok);
      if (!target || !ok) {
        combo.drop();
        show();
        return shake(target?.letters.node ?? tank);
      }
      hits++;
      target.letters.mark(++target.typed);
      fx.burst({ x: target.x, y: target.y + target.r * 0.6 }, 3, 'accent', 0.5);
      if (target.typed < target.letters.text.length) return;
      typedWords++;
      const up = combo.hit();
      const popping = target;
      pop(popping);
      if (up) fx.label({ x: popping.x, y: popping.y + 40 }, `combo \u00d7${combo.times}`, 'fg', 22);
      show();
    },
    erase: release,
    frame(seconds) {
      frost = Math.max(0, frost - seconds);
      tank.toggleAttribute('data-frost', frost > 0);
      const pace = frost ? 0.3 : 1;
      untilNext -= seconds * pace;
      if (bubbles.length < 14 && (untilNext <= 0 || !bubbles.length)) {
        blow();
        untilNext = Math.max(0.65, 1.5 - level() * 0.09);
      }
      const { clientWidth: width, clientHeight: height } = tank;
      const rise = height * (0.06 + level() * 0.009) * pace;
      for (const bubble of bubbles) {
        bubble.age += seconds;
        // They enter quickly, so a cleared tank never leaves the player waiting.
        bubble.y -= rise * seconds * (bubble.y > height - bubble.r ? 4 : 1);
        bubble.x += (bubble.vx + Math.sin(bubble.age * 1.3) * 12) * seconds;
        bubble.vx *= 1 - 1.5 * seconds;
      }
      // Bubbles nudge each other apart instead of overlapping.
      bubbles.forEach((a, i) => {
        for (const b of bubbles.slice(i + 1)) {
          const [dx, dy] = [b.x - a.x, b.y - a.y];
          const distance = Math.hypot(dx, dy) || 1;
          const overlap = a.r + b.r + 2 - distance;
          if (overlap <= 0) {
            if (-overlap > PULL) continue;
            const pull = 14 * seconds;
            a.x += (dx / distance) * pull;
            b.x -= (dx / distance) * pull;
            a.y += (dy / distance) * pull;
            b.y -= (dy / distance) * pull;
            continue;
          }
          const push = Math.min(overlap, 120 * seconds) / 2;
          a.x -= (dx / distance) * push;
          b.x += (dx / distance) * push;
          const lower = a.y > b.y ? a : b;
          lower.y += Math.abs(dy / distance) * push;
          a.vx -= (dx / distance) * overlap * 0.6;
          b.vx += (dx / distance) * overlap * 0.6;
        }
      });
      for (const bubble of [...bubbles]) {
        bubble.x = Math.min(Math.max(bubble.r, width - bubble.r), Math.max(bubble.r, bubble.x));
        bubble.node.style.transform = `translate(${bubble.x - bubble.r}px, ${bubble.y - bubble.r}px)`;
        bubble.node.toggleAttribute('data-danger', bubble.y - bubble.r < height * 0.2);
        if (bubble.y - bubble.r > 0) continue;
        remove(bubble);
        fx.burst({ x: bubble.x, y: bubble.r }, 14, 'error');
        fx.jolt(12);
        combo.drop();
        lives--;
        show();
        if (!lives) return over(score, `${plural(popped, 'bubble')} popped, longest chain ${bestChain}, ${percent(hits, keys)} of keys right.`);
      }
    },
  };
};
