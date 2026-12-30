import { root } from '../scripts/dom';

interface Particle { x: number; y: number; vx: number; vy: number; age: number; life: number; size: number; colour: string; gravity: number }
interface Ring { x: number; y: number; from: number; to: number; age: number; life: number; colour: string }
interface Label { x: number; y: number; text: string; age: number; life: number; colour: string; size: number }
interface Beam { x1: number; y1: number; x2: number; y2: number; age: number; life: number; colour: string }
export interface Point { x: number; y: number }
type Tint = 'accent' | 'fg' | 'error';

/** Bursts, rings and labels drawn on one canvas over the game. Silent when reduced motion is on. */
export class Effects {
  private readonly canvas = document.createElement('canvas');
  private readonly context = this.canvas.getContext('2d')!;
  private particles: Particle[] = [];
  private rings: Ring[] = [];
  private labels: Label[] = [];
  private beams: Beam[] = [];
  private colours: Record<Tint, string> = { accent: '', fg: '', error: '' };
  private last = 0;
  private running = false;

  constructor(private readonly arena: HTMLElement) {
    this.canvas.className = 'effects';
    this.canvas.setAttribute('aria-hidden', 'true');
    arena.append(this.canvas);
    const fit = () => {
      const scale = Math.min(2, devicePixelRatio);
      this.canvas.width = arena.clientWidth * scale;
      this.canvas.height = arena.clientHeight * scale;
      this.context.setTransform(scale, 0, 0, scale, 0, 0);
    };
    new ResizeObserver(fit).observe(arena);
    fit();
  }

  private get still(): boolean {
    return root.dataset.motion === 'reduced';
  }

  /** Reads the theme's colours. Called when a game starts. */
  reset(): void {
    const style = getComputedStyle(root);
    for (const tint of ['accent', 'fg', 'error'] as const) this.colours[tint] = style.getPropertyValue(`--${tint}`).trim();
    this.particles = [];
    this.rings = [];
    this.labels = [];
    this.beams = [];
  }

  /** The middle of an element, in the canvas's own measure. */
  at(node: Element): Point {
    const box = node.getBoundingClientRect();
    const own = this.arena.getBoundingClientRect();
    return { x: box.left - own.left + box.width / 2, y: box.top - own.top + box.height / 2 };
  }

  burst({ x, y }: Point, count = 16, tint: Tint = 'accent', power = 1): void {
    if (this.still) return;
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = (60 + Math.random() * 190) * power;
      this.particles.push({ x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, age: 0, life: 0.35 + Math.random() * 0.45, size: 1.5 + Math.random() * 3, colour: this.colours[i % 4 ? tint : 'fg'], gravity: 260 });
    }
    this.wake();
  }

  ring({ x, y }: Point, from: number, to: number, tint: Tint = 'accent'): void {
    if (this.still) return;
    this.rings.push({ x, y, from, to, age: 0, life: 0.45, colour: this.colours[tint] });
    this.wake();
  }

  beam(from: Point, to: Point): void {
    if (this.still) return;
    this.beams.push({ x1: from.x, y1: from.y, x2: to.x, y2: to.y, age: 0, life: 0.14, colour: this.colours.accent });
    this.wake();
  }

  label({ x, y }: Point, text: string, tint: Tint = 'accent', size = 20): void {
    if (this.still) return;
    this.labels.push({ x, y, text, age: 0, life: 0.9, colour: this.colours[tint], size });
    this.wake();
  }

  /** A knock on the whole playing field. */
  jolt(strength = 8): void {
    if (this.still) return;
    const field = this.arena.firstElementChild!;
    field.animate([0, -1, 0.8, -0.5, 0.25, 0].map((n) => ({ transform: `translate(${n * strength}px, ${Math.abs(n) * strength * 0.4}px)` })), { duration: 280 });
  }

  private wake(): void {
    if (this.running) return;
    this.running = true;
    this.last = performance.now();
    requestAnimationFrame(this.draw);
  }

  private readonly draw = (now: number): void => {
    const seconds = Math.min(0.05, Math.max(0, now - this.last) / 1000);
    this.last = now;
    const c = this.context;
    c.clearRect(0, 0, this.arena.clientWidth, this.arena.clientHeight);
    const alive = <T extends { age: number; life: number }>(items: T[]) => items.filter((item) => (item.age += seconds) < item.life);
    this.particles = alive(this.particles);
    this.rings = alive(this.rings);
    this.labels = alive(this.labels);
    this.beams = alive(this.beams);

    c.lineCap = 'round';
    for (const { x1, y1, x2, y2, age, life, colour } of this.beams) {
      c.globalAlpha = 1 - age / life;
      c.strokeStyle = colour;
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(x1, y1);
      c.lineTo(x2, y2);
      c.stroke();
    }
    for (const { x, y, from, to, age, life, colour } of this.rings) {
      const t = 1 - (1 - age / life) ** 3;
      c.globalAlpha = 1 - age / life;
      c.strokeStyle = colour;
      c.lineWidth = 3 * (1 - t) + 0.5;
      c.beginPath();
      c.arc(x, y, from + (to - from) * t, 0, Math.PI * 2);
      c.stroke();
    }
    for (const p of this.particles) {
      p.vy += p.gravity * seconds;
      p.vx *= 1 - 1.4 * seconds;
      p.x += p.vx * seconds;
      p.y += p.vy * seconds;
      c.globalAlpha = Math.min(1, (1 - p.age / p.life) * 1.6);
      c.fillStyle = p.colour;
      c.beginPath();
      c.arc(p.x, p.y, p.size * (1 - (p.age / p.life) * 0.6), 0, Math.PI * 2);
      c.fill();
    }
    c.textAlign = 'center';
    for (const { x, y, text, age, life, colour, size } of this.labels) {
      const t = age / life;
      c.globalAlpha = Math.min(1, (1 - t) * 2);
      c.fillStyle = colour;
      c.font = `800 ${size * (1 + 0.35 * Math.max(0, 1 - t * 6))}px Manrope, sans-serif`;
      const half = c.measureText(text).width / 2;
      c.fillText(text, Math.min(this.arena.clientWidth - half, Math.max(half, x)), Math.max(size, y - 46 * (1 - (1 - t) ** 2)));
    }
    c.globalAlpha = 1;
    this.running = this.particles.length + this.rings.length + this.labels.length + this.beams.length > 0;
    if (this.running) requestAnimationFrame(this.draw);
  };
}

/** Quick successes in a row. Every five raise the multiplier, up to five. */
export class Combo {
  count = 0;
  get times(): number {
    return Math.min(5, 1 + Math.floor(this.count / 5));
  }
  /** Returns true when the multiplier has just gone up. */
  hit(): boolean {
    const before = this.times;
    this.count++;
    return this.times > before;
  }
  drop(): void {
    this.count = 0;
  }
}
