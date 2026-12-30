import { SCENES, sceneFor, type Scene, type Solid } from '../config/scenes';
import { DEFAULT_THEME_ID, findTheme } from '../config/themes';
import { $, root } from './dom';
import { settings } from './preferences';

/**
 * A very small 3D renderer: flat-shaded solids turning in space, put in
 * perspective and painted on a 2D canvas. It draws the pieces drifting over the
 * artwork and the burst at the end of a run.
 */
type Vector = [x: number, y: number, z: number];
type Face = Vector[];
type Colour = [r: number, g: number, b: number];

interface Piece {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  /** Turn around each axis, and how fast it changes. */
  turn: Vector;
  spin: Vector;
  size: number;
  colour: Colour;
  phase: number;
}

/** Distance at which one unit is one pixel. */
const FOCUS = 700;
const NEAR = 260;
const FAR = 1500;
const FRAME = 1000 / 30;

/** Two halves folded along the middle, so that light catches one side at a time. */
const folded = (outline: [number, number][], fold: number): Face[] =>
  [1, -1].map((side) => outline.map(([x, y]): Vector => [x * side, y, Math.abs(x) * fold]));
const quad = (a: Vector, b: Vector, c: Vector, d: Vector): Face => [a, b, c, d];
const OCTAHEDRON: Face[] = [-1, 1].flatMap((y) => [[1, 0, 0, 1], [0, 1, -1, 0], [-1, 0, 0, -1], [0, -1, 1, 0]].map(([ax, az, bx, bz]): Face => [[0, y * 1.5, 0], [ax * 0.8, 0, az * 0.8], [bx * 0.8, 0, bz * 0.8]]));
const CUBE: Face[] = ([[0, 1, 2], [1, 2, 0], [2, 0, 1]] as const).flatMap(([a, b, c]) =>
  [-1, 1].map((side) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => { const p: Vector = [0, 0, 0]; p[a] = u * 0.8; p[b] = v * 0.8; p[c] = side * 0.8; return p; })));
const SOLIDS: Record<Solid, Face[]> = {
  petal: folded([[0, 1], [0.55, 0.45], [0.62, -0.25], [0.3, -0.9], [0, -0.7]], 0.55),
  leaf: folded([[0, 1.2], [0.42, 0.5], [0.5, -0.1], [0.24, -0.8], [0, -1.2]], 0.7),
  feather: folded([[0, 1.3], [0.2, 0.9], [0.32, 0.1], [0.24, -0.7], [0, -1.3]], 0.35),
  sheet: [quad([-0.8, -1, 0], [0.8, -1, 0], [0.8, 0, 0.3], [-0.8, 0, 0.3]), quad([-0.8, 0, 0.3], [0.8, 0, 0.3], [0.8, 1, 0], [-0.8, 1, 0])],
  coin: [Array.from({ length: 14 }, (_, i): Vector => [Math.cos((i / 7) * Math.PI), Math.sin((i / 7) * Math.PI), 0]), Array.from({ length: 14 }, (_, i): Vector => [Math.cos((i / 7) * Math.PI) * 0.68, Math.sin((i / 7) * Math.PI) * 0.68, 0.02])],
  crystal: OCTAHEDRON,
  cube: CUBE,
  // A six-pointed star; in motion it reads as a flake.
  flake: [Array.from({ length: 12 }, (_, i): Vector => { const r = i % 2 ? 0.32 : 1; return [Math.cos((i / 6) * Math.PI) * r, Math.sin((i / 6) * Math.PI) * r, 0]; })],
};

const toColour = (hex: string): Colour => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as Colour;
const between = (low: number, high: number): number => low + Math.random() * (high - low);
const any = <T>(items: T[]): T => items[Math.floor(Math.random() * items.length)];

function rotate([x, y, z]: Vector, [a, b, c]: Vector): Vector {
  const y1 = y * Math.cos(a) - z * Math.sin(a);
  const z1 = y * Math.sin(a) + z * Math.cos(a);
  const x2 = x * Math.cos(b) + z1 * Math.sin(b);
  const z2 = -x * Math.sin(b) + z1 * Math.cos(b);
  return [x2 * Math.cos(c) - y1 * Math.sin(c), x2 * Math.sin(c) + y1 * Math.cos(c), z2];
}

function paint(c: CanvasRenderingContext2D, piece: Piece, shape: Scene['shape'], middle: { x: number; y: number }, alpha: number): void {
  const scale = FOCUS / piece.z;
  const x = middle.x + piece.x * scale;
  const y = middle.y + piece.y * scale;
  const size = piece.size * scale;
  const [r, g, b] = piece.colour;
  // Far pieces sink into the background, very near ones fade before they fill the screen.
  c.globalAlpha = alpha * Math.min(1, (FAR + 200 - piece.z) / 700, (piece.z - 90) / 160);
  if (c.globalAlpha <= 0.01 || piece.z <= 90) return;

  if (shape === 'spark') {
    const pulse = 0.65 + 0.35 * Math.sin(piece.phase * 3);
    for (const [radius, strength] of [[3, 0.16], [1, 0.95]]) {
      c.fillStyle = `rgba(${r},${g},${b},${strength * pulse})`;
      c.beginPath();
      c.arc(x, y, size * radius, 0, Math.PI * 2);
      c.fill();
    }
  } else if (shape === 'streak') {
    const speed = Math.hypot(piece.vx, piece.vy) || 1;
    c.strokeStyle = `rgba(${r},${g},${b},0.5)`;
    c.lineWidth = Math.max(0.6, 1.4 * scale);
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x - (piece.vx / speed) * size, y - (piece.vy / speed) * size);
    c.stroke();
  } else if (shape === 'bubble') {
    c.strokeStyle = `rgba(${r},${g},${b},0.75)`;
    c.lineWidth = Math.max(0.7, 1.3 * scale);
    c.beginPath();
    c.arc(x, y, size, 0, Math.PI * 2);
    c.stroke();
    c.beginPath();
    c.arc(x, y, size * 0.7, Math.PI * 1.05, Math.PI * 1.45);
    c.stroke();
  } else {
    const solid = shape === 'crystal' || shape === 'cube';
    const faces = SOLIDS[shape].map((face) => face.map((point) => rotate(point, piece.turn)));
    if (solid) faces.sort((a, b) => depth(b) - depth(a));
    for (const face of faces) {
      const [p, q, s] = face;
      const u = [q[0] - p[0], q[1] - p[1], q[2] - p[2]];
      const v = [s[0] - p[0], s[1] - p[1], s[2] - p[2]];
      const normal = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      const length = Math.hypot(...normal) || 1;
      // Lit from the upper left, in front.
      const light = 0.42 + 0.58 * Math.abs((normal[0] * -0.4 + normal[1] * -0.6 + normal[2] * -0.7) / length);
      c.fillStyle = `rgba(${Math.round(r * light)},${Math.round(g * light)},${Math.round(b * light)},${solid ? 0.72 : 0.9})`;
      c.beginPath();
      face.forEach(([px, py, pz], i) => {
        const near = FOCUS / (piece.z + pz * piece.size);
        const at = [middle.x + (piece.x + px * piece.size) * near, middle.y + (piece.y + py * piece.size) * near] as const;
        if (i) c.lineTo(...at);
        else c.moveTo(...at);
      });
      c.closePath();
      c.fill();
    }
  }
}
const depth = (face: Face): number => face.reduce((sum, [, , z]) => sum + z, 0) / face.length;

function currentScene(): { scene: Scene; colours: Colour[] } {
  const theme = findTheme(root.dataset.theme) ?? findTheme(DEFAULT_THEME_ID)!;
  const scene: Scene = SCENES[sceneFor(theme)];
  // Pale tints would vanish on a light page.
  const tint = scene.tint && theme.mode === 'dark' ? [toColour(scene.tint)] : [];
  return { scene, colours: [toColour(theme.accent), toColour(theme.accent), ...tint, ...tint] };
}

function newPiece(scene: Scene, colours: Colour[]): Piece {
  const angle = () => Math.random() * Math.PI * 2;
  const spin = () => between(-1, 1) * scene.spin;
  return { x: 0, y: 0, z: between(NEAR + 100, FAR), vx: scene.wind * between(0.7, 1.3), vy: scene.fall * between(0.7, 1.3), vz: 0, turn: [angle(), angle(), angle()], spin: [spin(), spin(), spin()], size: scene.size * between(0.65, 1.25), colour: any(colours), phase: angle() };
}

function turn(piece: Piece, seconds: number): void {
  piece.phase += seconds;
  for (let i = 0; i < 3; i++) piece.turn[i] += piece.spin[i] * seconds;
}

const allowed = (): boolean => settings.animations && root.dataset.motion !== 'reduced';

function sized(canvas: HTMLCanvasElement): CanvasRenderingContext2D {
  const context = canvas.getContext('2d')!;
  // Soft, moving shapes do not need every pixel of a dense screen.
  const scale = Math.min(1.5, devicePixelRatio);
  canvas.width = canvas.clientWidth * scale;
  canvas.height = canvas.clientHeight * scale;
  context.setTransform(scale, 0, 0, scale, 0, 0);
  return context;
}

// ---------------------------------------------------------------- drifting pieces

let pieces: Piece[] = [];
let scene: Scene;
let ambient: HTMLCanvasElement | undefined;
let context: CanvasRenderingContext2D;
let frameId = 0;
let last = 0;
const pointer = { x: 0, y: 0 };
const camera = { x: 0, y: 0 };

/** Nothing moves while someone is typing, looking elsewhere, or has the artwork off. */
const shouldDrift = (): boolean => allowed() && settings.artwork && !document.hidden && !('running' in root.dataset) && !('framed' in root.dataset);

function fill(): void {
  const { scene: next, colours } = currentScene();
  scene = next;
  const { clientWidth: width, clientHeight: height } = ambient!;
  const count = Math.round(scene.count * (width < 700 ? 0.6 : 1));
  pieces = Array.from({ length: count }, () => {
    const piece = newPiece(scene, colours);
    const reach = piece.z / FOCUS;
    piece.x = between(-0.6, 0.6) * width * reach;
    piece.y = between(-0.6, 0.6) * height * reach;
    return piece;
  });
}

function drift(now: number): void {
  if (!shouldDrift()) {
    frameId = 0;
    return;
  }
  frameId = requestAnimationFrame(drift);
  if (now - last < FRAME - 2) return;
  const seconds = Math.min(0.1, (now - last) / 1000);
  last = now;
  const { clientWidth: width, clientHeight: height } = ambient!;
  context.clearRect(0, 0, width, height);
  camera.x += (pointer.x - camera.x) * 0.06;
  camera.y += (pointer.y - camera.y) * 0.06;
  for (const piece of pieces) {
    turn(piece, seconds);
    const sway = scene.shape === 'streak' ? 0 : Math.sin(piece.phase * 0.9) * 16;
    piece.x += (piece.vx + sway) * seconds;
    piece.y += piece.vy * seconds;
    // What leaves on one side comes back on the other.
    const reach = piece.z / FOCUS;
    const [w, h] = [width * 0.6 * reach + 40, height * 0.6 * reach + 40];
    if (piece.x < -w) piece.x = w;
    else if (piece.x > w) piece.x = -w;
    if (piece.y < -h) piece.y = h;
    else if (piece.y > h) piece.y = -h;
    // Near pieces shift more than far ones as the pointer moves.
    const shift = FOCUS / piece.z;
    paint(context, piece, scene.shape, { x: width / 2 - camera.x * 38 * shift, y: height / 2 - camera.y * 24 * shift }, 0.8);
  }
  context.globalAlpha = 1;
}

/** Starts or stops the drift to suit the settings and what the page is doing. */
export function updateScene(): void {
  if (!ambient) return;
  ambient.hidden = !allowed();
  if (frameId || !shouldDrift()) return;
  last = performance.now() - FRAME;
  frameId = requestAnimationFrame(drift);
}

export function startScene(): void {
  ambient = document.createElement('canvas');
  ambient.className = 'scene';
  $('#artwork').append(ambient);
  const fit = () => {
    if (!ambient!.clientWidth) return;
    context = sized(ambient!);
    fill();
  };
  fit();
  new ResizeObserver(fit).observe(ambient);
  new MutationObserver((changes) => {
    if (changes.some((change) => change.attributeName === 'data-theme')) fill();
    updateScene();
  }).observe(root, { attributes: true, attributeFilter: ['data-theme', 'data-running', 'data-motion', 'data-artwork', 'data-framed'] });
  document.addEventListener('visibilitychange', updateScene);
  document.addEventListener('pointermove', (event) => {
    pointer.x = (event.clientX / innerWidth) * 2 - 1;
    pointer.y = (event.clientY / innerHeight) * 2 - 1;
  }, { passive: true });
  updateScene();
}

// ---------------------------------------------------------------- the end of a run

/** Sends the theme's own shapes flying past the reader. A record sends twice as many. */
export function celebrate(record: boolean): void {
  if (!allowed()) return;
  document.querySelector('.celebration')?.remove();
  const canvas = document.createElement('canvas');
  canvas.className = 'celebration';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.append(canvas);
  const c = sized(canvas);
  const { scene: base, colours } = currentScene();
  // Rain and speed lines have no body of their own to throw, so they break into crystals.
  const shape = base.shape === 'streak' ? 'crystal' : base.shape;
  const size = { spark: 5, bubble: 16, crystal: 13 }[shape as string] ?? base.size * 1.15;
  const { clientWidth: width, clientHeight: height } = canvas;
  const burst = Array.from({ length: record ? 130 : 70 }, () => {
    const piece = newPiece({ ...base, size, spin: 5 }, colours);
    const angle = Math.random() * Math.PI * 2;
    const speed = between(120, 620);
    return Object.assign(piece, { x: 0, y: 0, z: between(900, 1300), vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed * 0.75 - 170, vz: -between(120, 760) });
  });
  const life = record ? 2.6 : 1.9;
  const started = performance.now();
  let before = started;
  const step = (now: number): void => {
    const age = (now - started) / 1000;
    const seconds = Math.min(0.05, Math.max(0, now - before) / 1000);
    before = now;
    if (age > life || !canvas.isConnected) return canvas.remove();
    c.clearRect(0, 0, width, height);
    const alpha = Math.min(1, (life - age) * 1.5);
    // A shock wave lying flat in space, seen at an angle.
    const wave = Math.min(1, age / 0.8);
    if (wave < 1) {
      const [r, g, b] = colours[0];
      c.globalAlpha = (1 - wave) * 0.7;
      c.strokeStyle = `rgb(${r},${g},${b})`;
      c.lineWidth = 3 * (1 - wave) + 0.5;
      c.beginPath();
      c.ellipse(width * 0.4, height * 0.42, width * 0.55 * wave ** 0.6, width * 0.2 * wave ** 0.6, -0.12, 0, Math.PI * 2);
      c.stroke();
    }
    for (const piece of burst) {
      turn(piece, seconds);
      piece.vx *= 1 - 0.7 * seconds;
      piece.vy += 230 * seconds;
      piece.x += piece.vx * seconds;
      piece.y += piece.vy * seconds;
      piece.z += piece.vz * seconds;
      paint(c, piece, shape, { x: width * 0.4, y: height * 0.42 }, alpha);
    }
    requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
