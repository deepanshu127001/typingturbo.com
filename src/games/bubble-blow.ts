import { element, percent, pick, plural, shake, type StartGame } from './game';
import { Combo } from './fx';

interface Bubble { node: HTMLElement; letter: string; cell: number; x: number; y: number; grown: number }

/** Bubbles swell until they burst. The later one is popped, the more it is worth. */
export const start: StartGame = ({ field, hud, sound, over, fx }) => {
  const tank = element('div', 'tank', field);
  const combo = new Combo();
  let bubbles: Bubble[] = [];
  let score = 0;
  let popped = 0;
  let perfect = 0;
  let lives = 5;
  let keys = 0;
  let untilNext = 0;
  const level = () => 1 + Math.floor(popped / 12);
  const show = () => hud([['score', String(score)], ['level', String(level())], ['combo', `\u00d7${combo.times}`], ['lives', String(lives)]]);
  // Room for about eight full-grown bubbles, whatever the screen.
  const size = () => Math.max(26, Math.min(68, Math.sqrt((tank.clientWidth * tank.clientHeight) / 38)));
  const worth = (grown: number) => Math.max(1, Math.ceil(grown * 10));

  function blow(): void {
    const full = size();
    const columns = Math.max(1, Math.floor(tank.clientWidth / (full * 2.1)));
    const rows = Math.max(1, Math.floor(tank.clientHeight / (full * 2.1)));
    const free = Array.from({ length: columns * rows }, (_, i) => i).filter((cell) => bubbles.every((bubble) => bubble.cell !== cell));
    if (!free.length) return;
    const cell = pick(free);
    const letter = pick([...'abcdefghijklmnopqrstuvwxyz'].filter((l) => bubbles.every((bubble) => bubble.letter !== l)));
    const node = element('div', 'bubble', tank);
    element('span', '', node, letter);
    node.style.width = node.style.height = `${full * 2}px`;
    bubbles.push({ node, letter, cell, x: ((cell % columns) + 0.5) * (tank.clientWidth / columns), y: (Math.floor(cell / columns) + 0.5) * (tank.clientHeight / rows), grown: 0 });
  }
  function remove(bubble: Bubble): void {
    bubbles = bubbles.filter((other) => other !== bubble);
    bubble.node.remove();
  }
  show();

  return {
    press(character) {
      if (character === ' ') return;
      keys++;
      const bubble = bubbles.find(({ letter }) => letter === character);
      sound(Boolean(bubble));
      if (!bubble) {
        combo.drop();
        show();
        return shake(tank);
      }
      popped++;
      const ripe = bubble.grown > 0.8;
      if (ripe) perfect++;
      const up = combo.hit();
      const points = worth(bubble.grown) * combo.times;
      score += points;
      const radius = size() * (0.35 + bubble.grown * 0.65);
      fx.burst(bubble, 8 + Math.round(bubble.grown * 28), 'accent', 0.6 + bubble.grown);
      fx.ring(bubble, radius, radius * (ripe ? 2.4 : 1.5));
      fx.label(bubble, ripe ? `just in time +${points}` : `+${points}`, ripe ? 'fg' : 'accent', ripe ? 24 : 18);
      if (up) fx.label({ x: bubble.x, y: bubble.y + 36 }, `combo \u00d7${combo.times}`, 'fg', 22);
      remove(bubble);
      show();
    },
    frame(seconds) {
      untilNext -= seconds;
      const most = Math.min(8, 3 + level());
      if (untilNext <= 0 && bubbles.length < most) {
        blow();
        untilNext = Math.max(0.35, 0.75 - level() * 0.05);
      }
      const growth = seconds / Math.max(1.5, 4.2 - level() * 0.3);
      for (const bubble of [...bubbles]) {
        bubble.grown += growth;
        const { node, x, y, grown } = bubble;
        const full = size();
        // Trembles as it is about to go.
        const nervous = grown > 0.8 ? Math.sin(grown * 260) * 2 : 0;
        node.style.transform = `translate(${x - full + nervous}px, ${y - full}px) scale(${0.35 + Math.min(1, grown) * 0.65})`;
        node.toggleAttribute('data-danger', grown > 0.8);
        if (grown < 1) continue;
        remove(bubble);
        fx.burst(bubble, 24, 'error', 1.3);
        fx.jolt(10);
        combo.drop();
        lives--;
        show();
        if (!lives) return over(score, `${plural(popped, 'bubble')} popped, ${perfect} of them just in time, ${percent(popped, keys)} of keys right.`);
      }
    },
  };
};
