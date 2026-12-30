import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { SCENE_THEMES, SCENES, sceneFor } from '../src/config/scenes';
import { THEMES } from '../src/config/themes';
import { addRun, clearRuns, readRuns } from '../src/scripts/history';

it('gives every theme a scene, and names no theme that is gone', () => {
  const ids = THEMES.map((theme) => theme.id);
  for (const theme of THEMES) expect(SCENES[sceneFor(theme)], theme.id).toBeDefined();
  expect(SCENE_THEMES.filter((id) => !ids.includes(id))).toEqual([]);
});

let store: Map<string, string>;
let room = Infinity;
beforeEach(() => {
  store = new Map();
  room = Infinity;
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => {
      if (value.length > room) throw new Error('full');
      store.set(key, value);
    },
    removeItem: (key: string) => store.delete(key),
  });
});
afterEach(() => vi.unstubAllGlobals());

const run = (score: number) => ({ kind: 'test' as const, name: '30 seconds, english', score });

it('keeps every finished run in order', () => {
  addRun(run(50));
  addRun(run(61));
  expect(readRuns().map((r) => r.score)).toEqual([50, 61]);
  clearRuns();
  expect(readRuns()).toEqual([]);
});

it('drops the oldest runs when storage is full, never the newest', () => {
  for (let i = 0; i < 20; i++) addRun(run(i));
  room = 900;
  addRun(run(99));
  const scores = readRuns().map((r) => r.score);
  expect(scores.at(-1)).toBe(99);
  expect(scores.length).toBeLessThan(20);
});

it('survives damaged data', () => {
  store.set('keytempo-history', '[{"at":1},null,{"at":2,"kind":"test","name":"x","score":40}]');
  expect(readRuns()).toHaveLength(1);
  store.set('keytempo-history', '{nope');
  expect(readRuns()).toEqual([]);
});
