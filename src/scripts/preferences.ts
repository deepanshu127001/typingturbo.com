import { DEFAULT_SETTINGS, type Settings } from '../config/settings';
import type { AudioEngine } from '../engine/AudioEngine';
import { $, root } from './dom';
import { readSaved, save } from './storage';
import { currentTheme } from './theme';

export const settings: Settings = {
  ...DEFAULT_SETTINGS,
  reducedMotion: matchMedia('(prefers-reduced-motion: reduce)').matches,
  fontSize: 0, // 0 keeps the responsive size from the stylesheet until the user picks one
  ...readSaved().settings,
};

let audio: AudioEngine | undefined;
let Engine: typeof AudioEngine | undefined;
let context: AudioContext | undefined;

export function updateSettings(change: Partial<Settings>): void {
  Object.assign(settings, change);
  if (Object.keys(change).length) save((saved) => Object.assign(saved.settings, change));
  const set = (key: string, value: string | false) => (value === false ? delete root.dataset[key] : (root.dataset[key] = value));
  set('smoothCaret', settings.smoothCaret && '');
  set('caret', settings.caretShape);
  set('artwork', !settings.artwork && 'hidden');
  set('motion', settings.reducedMotion && 'reduced');
  set('focus', (settings.alwaysFocus || 'running' in root.dataset) && '');

  root.style.setProperty('--user-art-opacity', String(settings.artworkOpacity / 100));
  root.style.setProperty('--type-font', `'${settings.font}'`);
  root.style.setProperty('--type-leading', String(settings.lineHeight));
  if (settings.fontSize) root.style.setProperty('--type-size', `${settings.fontSize / 16}rem`);

  $('#sound').setAttribute('aria-pressed', String(settings.sound));
  $('#artwork-toggle').setAttribute('aria-pressed', String(settings.artwork));
  if (change.sound === false) {
    cancelPreview();
    audio?.silence();
  }
  if (settings.sound) void loadAudio();
  if (audio) audio.volume = settings.volume;
  if ('animations' in change) void import('./scene').then(({ updateScene }) => updateScene());
}

/** Browsers, Safari above all, only let audio start or resume directly inside a click or key press. */
function unlockAudio(): void {
  if (!settings.sound) return;
  // Sound is on from the start, but a page may not make any before its visitor has done something.
  if (!context && navigator.userActivation?.hasBeenActive === false) return;
  context ??= new AudioContext();
  // Built inside the key press itself, so that the very first key is heard.
  if (Engine && !audio) {
    audio = new Engine(context);
    audio.volume = settings.volume;
  }
  if (context.state !== 'running') context.resume().catch(() => undefined);
}
for (const type of ['pointerup', 'click', 'keydown']) document.addEventListener(type, unlockAudio, { capture: true, passive: true });

/** The audio code is only fetched while sound is on, and waits for the first key or click. */
async function loadAudio(): Promise<void> {
  unlockAudio(); // before the first await, while still inside the click
  if (audio) return;
  Engine = (await import('../engine/AudioEngine')).AudioEngine;
  unlockAudio();
}

export function playKey(ok: boolean): void {
  cancelPreview(); // real typing takes over from a preview
  play(ok);
}

function play(ok: boolean): void {
  if (!settings.sound || !audio) return;
  if (!ok && settings.errorSound) audio.error();
  else audio.key(settings.soundProfile === 'theme' ? currentTheme().sound : settings.soundProfile);
}

let previewTimers: ReturnType<typeof setTimeout>[] = [];
let previewId = 0;

function cancelPreview(): void {
  previewId++;
  previewTimers.forEach(clearTimeout);
  previewTimers = [];
}

/** Plays a few keystrokes, waiting for the audio code if sound was only just switched on. */
export async function previewSound(taps: number): Promise<void> {
  cancelPreview();
  const id = previewId;
  await loadAudio();
  // Bluetooth output can take a second to wake; without this the taps would be over before it did.
  if (context?.state !== 'running') await context?.resume().catch(() => undefined);
  if (id !== previewId) return; // switched off, replaced or overtaken by typing meanwhile
  previewTimers = Array.from({ length: taps }, (_, i) => setTimeout(() => play(true), i * 130));
}
