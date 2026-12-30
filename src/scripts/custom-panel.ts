import { DURATION_LIMITS, WORD_LIMITS, clampInt, type TestConfig } from '../config/modes';
import { $, $$ } from './dom';

const MAX_CHARACTERS = 20000;
const custom = $<HTMLDialogElement>('#custom');
const text = $<HTMLTextAreaElement>('#custom-text');
const error = $('#custom-error');
const file = $<HTMLInputElement>('#custom-file');
const length = $<HTMLDialogElement>('#length');
const lengthForm = $<HTMLFormElement>('#length-form');

let onPassage: (words: string[]) => void = () => {};
let onLength: (change: Partial<TestConfig>) => void = () => {};
let lengthMode: 'time' | 'words' = 'time';

$('#custom-form').addEventListener('submit', (event) => {
  event.preventDefault();
  const words = text.value.slice(0, MAX_CHARACTERS).split(/\s+/).filter(Boolean);
  if (!words.length) return fail('Add some text first.');
  onPassage(words);
  custom.close();
});

file.addEventListener('change', async () => {
  const chosen = file.files?.[0];
  file.value = '';
  if (!chosen) return;
  if (chosen.size > 1_000_000) return fail('That file is over 1 MB. Choose a smaller text file.');
  const content = await chosen.text();
  if (content.includes('\0')) return fail('That file is not plain text. Choose a .txt file.');
  text.value = content.slice(0, MAX_CHARACTERS);
  if (content.length > MAX_CHARACTERS) fail(`Only the first ${MAX_CHARACTERS.toLocaleString()} characters were kept.`);
  else error.hidden = true;
});
text.addEventListener('input', () => (error.hidden = true));

lengthForm.addEventListener('submit', (event) => {
  event.preventDefault();
  submitLength($<HTMLInputElement>(`[data-for=${lengthMode}] input`, lengthForm).value);
});
for (const button of $$('[data-value]', lengthForm)) button.addEventListener('click', () => submitLength(button.dataset.value!));

export function openCustom(callback: typeof onPassage): void {
  onPassage = callback;
  error.hidden = true;
  custom.showModal();
  text.focus();
}

export function openLength(config: TestConfig, callback: typeof onLength): void {
  onLength = callback;
  lengthMode = config.mode === 'words' ? 'words' : 'time';
  for (const group of $$('[data-for]', lengthForm)) {
    const active = group.dataset.for === lengthMode;
    group.hidden = !active;
    const input = $<HTMLInputElement>('input', group);
    input.disabled = !active; // hidden required fields would otherwise block the form
    if (active) input.value = String(lengthMode === 'time' ? config.duration : config.words);
  }
  length.showModal();
  $<HTMLInputElement>(`[data-for=${lengthMode}] input`, lengthForm).select();
}

function submitLength(value: string): void {
  onLength(
    lengthMode === 'time'
      ? { duration: clampInt(value, DURATION_LIMITS, 30) }
      : { words: clampInt(value, WORD_LIMITS, 25) },
  );
  length.close();
}

function fail(message: string): void {
  error.textContent = message;
  error.hidden = false;
}
