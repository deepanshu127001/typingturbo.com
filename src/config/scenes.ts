import type { ThemeCategory } from './themes';

export type Solid = 'petal' | 'leaf' | 'sheet' | 'crystal' | 'cube' | 'coin' | 'feather' | 'flake';
export interface Scene {
  shape: Solid | 'spark' | 'streak' | 'bubble';
  /** Pieces drifting over the artwork. */
  count: number;
  /** Pixels a second, before perspective. */
  fall: number;
  wind: number;
  size: number;
  /** Turns, in radians a second. */
  spin: number;
  /** Used beside the theme's own accent. */
  tint?: string;
}

/** What drifts through each kind of world. Falls below zero rise. */
export const SCENES = {
  petals: { shape: 'petal', count: 26, fall: 34, wind: -26, size: 13, spin: 1.1, tint: '#ffb7cf' },
  leaves: { shape: 'leaf', count: 20, fall: 38, wind: -34, size: 16, spin: 1 },
  snow: { shape: 'flake', count: 38, fall: 40, wind: -10, size: 7, spin: 0.5, tint: '#eaf4ff' },
  rain: { shape: 'streak', count: 60, fall: 620, wind: -60, size: 20, spin: 0 },
  embers: { shape: 'spark', count: 44, fall: -42, wind: 14, size: 3, spin: 0, tint: '#ffb35c' },
  stars: { shape: 'spark', count: 60, fall: -5, wind: 5, size: 2.4, spin: 0, tint: '#ffffff' },
  crystals: { shape: 'crystal', count: 16, fall: -14, wind: 6, size: 14, spin: 0.8 },
  cubes: { shape: 'cube', count: 14, fall: -16, wind: 0, size: 12, spin: 0.7 },
  papers: { shape: 'sheet', count: 14, fall: 26, wind: -20, size: 18, spin: 0.8, tint: '#efe6d2' },
  coins: { shape: 'coin', count: 14, fall: 26, wind: 0, size: 11, spin: 1.8 },
  feathers: { shape: 'feather', count: 15, fall: 22, wind: -22, size: 21, spin: 0.7 },
  bubbles: { shape: 'bubble', count: 22, fall: -32, wind: 4, size: 11, spin: 0 },
  speed: { shape: 'streak', count: 30, fall: 0, wind: -760, size: 46, spin: 0 },
} satisfies Record<string, Scene>;
export type SceneId = keyof typeof SCENES;

const BY_CATEGORY: Record<ThemeCategory, SceneId> = {
  anime: 'embers', heroines: 'petals', superheroes: 'crystals', wizarding: 'stars', cinematic: 'stars', sports: 'coins', cars: 'speed', minimal: 'cubes',
};
const BY_THEME: Record<string, SceneId> = {
  limitless: 'crystals', rumbling: 'embers', 'humanitys-strongest': 'rain', 'heavenly-restriction': 'petals', sharingan: 'feathers', solo: 'crystals',
  moonfall: 'leaves', 'yellow-flash': 'papers', 'straw-hat': 'bubbles', 'three-blades': 'leaves', 'water-breathing': 'rain', 'white-fang': 'crystals',
  alchemy: 'cubes', 'space-cowboy': 'stars',
  'red-scarf': 'leaves', butterfly: 'petals', 'pirate-queen': 'coins', evergreen: 'leaves', 'violet-letters': 'papers', starlight: 'stars',
  'lo-fi-library': 'papers', 'peach-soda': 'bubbles', 'night-drive': 'speed', 'matcha-break': 'leaves', 'vinyl-dreams': 'coins', 'rain-check': 'rain', 'last-chord': 'embers',
  webslinger: 'cubes', symbiote: 'bubbles', asgard: 'rain', 'mystic-arts': 'embers', 'god-of-mischief': 'coins',
  gryffindor: 'embers', slytherin: 'bubbles', ravenclaw: 'feathers', hufflepuff: 'leaves', 'hogwarts-winter': 'snow', 'forbidden-forest': 'leaves', 'dark-arts': 'feathers',
  'tokyo-midnight': 'rain', 'rainy-seoul': 'rain', cyberpunk: 'cubes', 'japanese-sakura': 'petals', 'nordic-mountains': 'snow',
  'lewis-hamilton': 'speed', 'usain-bolt': 'speed',
  'coffee-house': 'papers', 'pure-oled-black': 'stars', 'minimal-ivory': 'feathers', 'matcha-green': 'leaves', 'vintage-newspaper': 'papers',
};

export const sceneFor = (theme: { id: string; category: ThemeCategory }): SceneId => BY_THEME[theme.id] ?? BY_CATEGORY[theme.category];
/** Exported for the tests. */
export const SCENE_THEMES = Object.keys(BY_THEME);
