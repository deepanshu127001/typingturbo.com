export type CaretShape = 'line' | 'block' | 'underline';
export type SoundProfile =
  | 'blue' | 'creamy' | 'thock' | 'tack' | 'typewriter' | 'soft'
  | 'rain' | 'piano' | 'marimba' | 'musicbox' | 'chime' | 'paper'
  | 'bubbles' | 'wood' | 'glass' | 'arcade' | 'futuristic';
/** 'theme' plays whichever sound belongs to the current theme. */
export type SoundChoice = SoundProfile | 'theme';

export interface Settings {
  artwork: boolean;
  artworkOpacity: number;
  /** Shapes drifting over the artwork, and the burst when a run ends. */
  animations: boolean;
  alwaysFocus: boolean;
  /** When off, nothing typed can be erased, so mistakes stay. */
  backspace: boolean;
  /** Speed and accuracy beside the counter while typing. */
  liveStats: boolean;
  smoothCaret: boolean;
  caretShape: CaretShape;
  font: string;
  fontSize: number;
  lineHeight: number;
  sound: boolean;
  soundProfile: SoundChoice;
  errorSound: boolean;
  volume: number;
  reducedMotion: boolean;
}

export const DEFAULT_SETTINGS: Readonly<Settings> = {
  artwork: true,
  artworkOpacity: 100,
  animations: true,
  alwaysFocus: false,
  backspace: true,
  liveStats: false,
  smoothCaret: true,
  caretShape: 'line',
  font: 'JetBrains Mono',
  fontSize: 32,
  lineHeight: 1.65,
  sound: false,
  soundProfile: 'theme',
  errorSound: true,
  volume: 50,
  reducedMotion: false,
};

export const FONTS = [
  'JetBrains Mono',
  'IBM Plex Mono',
  'Fira Code',
  'Roboto Mono',
  'Source Code Pro',
  'Space Mono',
];

export const CARET_SHAPES: CaretShape[] = ['line', 'block', 'underline'];

export const SOUND_GROUPS: { label: string; sounds: { id: SoundProfile; label: string }[] }[] = [
  {
    label: 'Keyboards',
    sounds: [
      { id: 'blue', label: 'mechanical blue' },
      { id: 'creamy', label: 'creamy' },
      { id: 'thock', label: 'deep thock' },
      { id: 'tack', label: 'tacky' },
      { id: 'typewriter', label: 'typewriter' },
      { id: 'soft', label: 'soft' },
    ],
  },
  {
    label: 'Soothing',
    sounds: [
      { id: 'rain', label: 'raindrops' },
      { id: 'piano', label: 'felt piano' },
      { id: 'marimba', label: 'marimba' },
      { id: 'musicbox', label: 'music box' },
      { id: 'chime', label: 'magical chime' },
      { id: 'paper', label: 'paper' },
    ],
  },
  {
    label: 'Playful',
    sounds: [
      { id: 'bubbles', label: 'bubbles' },
      { id: 'wood', label: 'wood block' },
      { id: 'glass', label: 'glass' },
      { id: 'arcade', label: 'arcade' },
      { id: 'futuristic', label: 'futuristic' },
    ],
  },
];

export const SOUND_PROFILES = SOUND_GROUPS.flatMap((group) => group.sounds);

/** Named after the site's first name; renaming them would lose what visitors have saved.
 *  The two localStorage entries the site uses: choices and best scores, and every finished run. */
export const STORAGE_KEY = 'keytempo';
export const HISTORY_KEY = 'keytempo-history';

const LIMITS: Partial<Record<keyof Settings, [number, number]>> = {
  artworkOpacity: [10, 100], fontSize: [20, 44], lineHeight: [1.4, 2], volume: [5, 100],
};
const CHOICES: Partial<Record<keyof Settings, readonly string[]>> = {
  caretShape: CARET_SHAPES, font: FONTS, soundProfile: ['theme', ...SOUND_PROFILES.map((p) => p.id)],
};

/** Keeps only settings that still exist and still hold a valid value. */
export function cleanSettings(raw: unknown): Partial<Settings> {
  if (!raw || typeof raw !== 'object') return {};
  const valid = Object.entries(raw).filter(([name, value]) => {
    const key = name as keyof Settings;
    if (!Object.hasOwn(DEFAULT_SETTINGS, key) || typeof value !== typeof DEFAULT_SETTINGS[key]) return false;
    const limits = LIMITS[key];
    if (limits) return value >= limits[0] && value <= limits[1];
    return CHOICES[key]?.includes(value) ?? true;
  });
  return Object.fromEntries(valid);
}
