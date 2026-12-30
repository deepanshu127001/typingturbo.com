import { SOUND_PROFILES, type Settings } from '../config/settings';
import { $, $$, root } from './dom';
import { previewSound, settings, updateSettings } from './preferences';
import { clearSaved } from './storage';
import { currentTheme } from './theme';

const dialog = $<HTMLDialogElement>('#settings');
const form = $<HTMLFormElement>('#settings-form');
const UNITS: Record<string, string> = { fontSize: 'px', artworkOpacity: '%', volume: '%', lineHeight: '' };

form.addEventListener('submit', (event) => event.preventDefault());
form.addEventListener('input', (event) => {
  const field = event.target as HTMLInputElement | HTMLSelectElement;
  const value =
    field instanceof HTMLInputElement && field.type === 'checkbox' ? field.checked
    : field.type === 'range' ? Number(field.value)
    : field.value;
  updateSettings({ [field.name]: value } as Partial<Settings>);
  if (field.name === 'soundProfile' && !settings.sound) {
    // Picking a sound means wanting to hear it.
    updateSettings({ sound: true });
    $<HTMLInputElement>('[name=sound]', form).checked = true;
  }
  showOutputs();
  if (settings.sound) {
    if (field.name === 'soundProfile' || field.name === 'sound') void previewSound(4);
    else if (field.name === 'volume') void previewSound(1);
  }
});

const clear = $('#clear-data');
/** Asks once more on the button itself, because best scores cannot be brought back. */
function armClear(armed: boolean): void {
  clear.toggleAttribute('data-armed', armed);
  clear.textContent = armed ? 'yes, clear everything' : 'clear my data';
}
clear.addEventListener('click', () => {
  if (!('armed' in clear.dataset)) return armClear(true);
  // A fresh page is the simplest way to put every default back.
  if (clearSaved()) location.assign('/');
  else clear.textContent = 'could not clear';
});
clear.addEventListener('blur', () => armClear(false));
dialog.addEventListener('close', () => armClear(false));

export function openSettings(): void {
  for (const field of $$<HTMLInputElement | HTMLSelectElement>('[name]', form)) {
    const value = settings[field.name as keyof Settings];
    if (field instanceof HTMLInputElement && field.type === 'checkbox') field.checked = Boolean(value);
    else if (field instanceof HTMLInputElement && field.type === 'radio') field.checked = field.value === value;
    else field.value = String(value || Math.round(parseFloat(getComputedStyle(root).getPropertyValue('--type-size')) * 16));
  }
  $('#theme-sound').textContent = SOUND_PROFILES.find((p) => p.id === currentTheme().sound)!.label;
  showOutputs();
  dialog.showModal();
}

function showOutputs(): void {
  for (const range of $$<HTMLInputElement>('input[type=range]', form)) {
    range.parentElement!.querySelector('output')!.textContent = range.value + UNITS[range.name];
  }
}
