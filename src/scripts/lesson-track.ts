import { LESSONS, lessonLabel } from '../config/lessons';
import bank from '../data/words/bank.json';
import common from '../data/words/common.json';
import { keyFor, lessonWords } from '../engine/Lesson';
import { $, $$ } from './dom';
import { lessonProgress, PASS } from './lesson-progress';
import type { Track } from './track';

const lesson = LESSONS.find(({ id }) => id === $('#lesson-keys').dataset.lesson)!;
const pool = [...common.english, ...bank.adjectives, ...bank.nouns, ...bank.verbs, ...bank.adverbs];
const keys = new Map($$('#lesson-keys [data-key]').map((key) => [key.dataset.key!, key]));
const fingers = $$('#lesson-keys [data-finger]');
const steps = $$('#lesson-steps [data-step]');

function press(id: string, how: 'data-pressed' | 'data-wrong'): void {
  const key = keys.get(id);
  if (!key) return;
  // Taking the mark off and reading the layout lets the same key animate twice in a row.
  key.removeAttribute(how);
  void key.offsetWidth;
  key.setAttribute(how, '');
}
for (const key of keys.values()) {
  key.addEventListener('animationend', () => {
    key.removeAttribute('data-pressed');
    key.removeAttribute('data-wrong');
  });
}

function showSteps(): void {
  const progress = lessonProgress();
  for (const step of steps) step.toggleAttribute('data-done', (progress.get(step.dataset.step!) ?? 0) >= PASS);
}
showSteps();

export const track: Track = {
  kind: 'lesson',
  config: { mode: 'words' },
  take: () => lessonWords(lesson, pool),
  label: () => lessonLabel(lesson),
  sentences: [],
  next(character) {
    const target = character === undefined ? undefined : keyFor(character);
    for (const [id, key] of keys) key.toggleAttribute('data-next', Boolean(target) && (id === target!.key || id === `shift-${target!.shift}`));
    for (const finger of fingers) {
      const name = finger.dataset.finger;
      finger.toggleAttribute('data-next', Boolean(target) && (name === target!.finger || name === `${target!.shift} little`));
    }
    $('#lesson-finger').textContent = target ? `${target.finger}${target.shift ? ` + ${target.shift} shift` : ''}` : '';
  },
  typed({ key, ok }) {
    const pressed = keyFor(key);
    if (pressed) press(pressed.key, ok ? 'data-pressed' : 'data-wrong');
  },
  progress: (share) => $('#lesson-steps [aria-current]').style.setProperty('--p', String(share)),
  finished: showSteps,
};
