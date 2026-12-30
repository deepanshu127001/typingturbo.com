import { SITE } from '../config/site';
import type { Theme } from '../config/themes';
import type { Summary } from '../engine/Statistics';

/** The formats people post: a square, a phone story and a link preview. */
const FORMATS = { square: [1080, 1080], story: [1080, 1920], wide: [1200, 630] } as const;
export type CardFormat = keyof typeof FORMATS;

export interface Shared {
  summary: Summary;
  /** What was typed, such as "30 seconds, english". Never the text itself. */
  test: string;
}

const percent = (n: number): string => `${n === 100 ? 100 : Math.min(99, Math.round(n))}%`;

export function resultText({ summary, test }: Shared): string {
  return `${Math.round(summary.wpm)} wpm, ${percent(summary.accuracy)} accuracy, ${Math.round(summary.consistency)}% consistency (${test}). ${SITE.url}`;
}

/** Draws the result over the theme's artwork, entirely in the browser. */
export async function renderCard({ summary, test }: Shared, theme: Theme, format: CardFormat): Promise<Blob> {
  const [width, height] = FORMATS[format];
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const c = canvas.getContext('2d')!;
  c.fillStyle = theme.background;
  c.fillRect(0, 0, width, height);

  await Promise.all(['800 200px Manrope', '400 30px "JetBrains Mono"'].map((font) => document.fonts.load(font)));
  const art = new Image();
  art.src = `${theme.wallpaper}-1600.webp`;
  // Without the artwork the card is still complete in the theme's colours.
  if (await art.decode().then(() => true, () => false)) drawArt(c, art, theme.background, width, height, format);

  const left = Math.round(width * 0.07);
  const bottom = height - (format === 'story' ? 150 : left);
  const text = (value: string, x: number, y: number, font: string, colour: string) => {
    c.font = font;
    c.fillStyle = colour;
    c.fillText(value, x, y);
    return c.measureText(value).width;
  };
  const small = format === 'wide' ? 24 : 30;
  const mono = `400 ${small}px "JetBrains Mono"`;
  const big = format === 'wide' ? 190 : 270;

  drawWordmark(c, left, format === 'story' ? 150 : left, format === 'wide' ? 34 : 42, theme.foreground);
  text(`${test}  /  ${theme.name}`, left, bottom - small * 1.7, mono, theme.foreground);
  text(new URL(SITE.url).host, left, bottom, mono, theme.accent);

  const stats = bottom - small * 4.2;
  let x = left;
  for (const [label, value] of [['accuracy', percent(summary.accuracy)], ['consistency', `${Math.round(summary.consistency)}%`]]) {
    text(label, x, stats - small * 2, mono, theme.muted);
    x += Math.max(c.measureText(label).width, text(value, x, stats, `800 ${small * 1.8}px Manrope`, theme.foreground)) + small * 2;
  }
  const speed = stats - small * 4.2;
  const wide = text(String(Math.round(summary.wpm)), left - big * 0.03, speed, `800 ${big}px Manrope`, theme.accent);
  text('wpm', left + wide + small * 0.6, speed, `400 ${small * 1.4}px "JetBrains Mono"`, theme.foreground);

  return new Promise((resolve, reject) => canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('No image'))), 'image/png'));
}

function drawArt(c: CanvasRenderingContext2D, art: HTMLImageElement, background: string, width: number, height: number, format: CardFormat): void {
  const [x, w, h] = format === 'wide' ? [width * 0.42, width * 0.58, height] : [0, width, format === 'story' ? height * 0.68 : height * 0.86];
  const scale = Math.max(w / art.width, h / art.height);
  c.save();
  c.beginPath();
  c.rect(x, 0, w, h);
  c.clip();
  // Subjects stand on the right of their pictures, near the top.
  c.drawImage(art, x + w - art.width * scale, (h - art.height * scale) * 0.3, art.width * scale, art.height * scale);
  c.restore();
  const fade = (x0: number, y0: number, x1: number, y1: number, stops: [number, number][]) => {
    const gradient = c.createLinearGradient(x0, y0, x1, y1);
    for (const [at, alpha] of stops) gradient.addColorStop(at, background + Math.round(alpha * 255).toString(16).padStart(2, '0'));
    c.fillStyle = gradient;
    c.fillRect(0, 0, width, height);
  };
  if (format === 'wide') fade(x, 0, x + w * 0.6, 0, [[0, 1], [0.4, 0.75], [1, 0]]);
  else fade(0, h * 0.22, 0, h, [[0, 0], [0.45, 0.72], [0.8, 0.95], [1, 1]]);
  fade(0, 0, 0, height * 0.22, [[0, 0.7], [1, 0]]);
}

function drawWordmark(c: CanvasRenderingContext2D, x: number, y: number, size: number, colour: string): void {
  const unit = size / 24;
  c.strokeStyle = colour;
  c.lineWidth = 2.4 * unit;
  c.lineCap = 'round';
  c.beginPath();
  for (const start of [1.5, 10.5, 19.5]) {
    c.moveTo(x + start * unit, y + size * 0.72);
    c.lineTo(x + (start + 6.5) * unit, y + size * 0.72 - 14 * unit);
  }
  c.stroke();
  c.font = `800 ${size}px Manrope`;
  c.fillStyle = colour;
  c.fillText('TypingTurbo', x + size * 1.6, y + size * 0.74);
}
