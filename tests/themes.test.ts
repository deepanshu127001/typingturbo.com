import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { THEMES } from '../src/config/themes';

const luminance = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: string, b: string) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

it('has 78 uniquely named themes', () => {
  expect(THEMES).toHaveLength(78);
  expect(new Set(THEMES.map((t) => t.id)).size).toBe(78);
});

describe.each(THEMES.map((t) => [t.id, t] as const))('%s', (_, theme) => {
  it('meets WCAG AA for every text colour', () => {
    for (const key of ['foreground', 'muted', 'accent', 'error'] as const) {
      expect(contrast(theme[key], theme.background), key).toBeGreaterThanOrEqual(4.5);
    }
  });
  it('has every image file', () => {
    for (const suffix of ['-1600.avif', '-1600.webp', '-800.avif', '-800.webp']) {
      expect(existsSync(`public${theme.wallpaper}${suffix}`), suffix).toBe(true);
    }
    expect(existsSync(`public${theme.thumbnail}`)).toBe(true);
  });
});
