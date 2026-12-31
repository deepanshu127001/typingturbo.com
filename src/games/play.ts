import { gameKey } from '../config/games';
import common from '../data/words/common.json';
import sentences from '../data/passages/english.json';
import { toWords } from '../engine/PassageSource';
import { $, root } from '../scripts/dom';
import { playKey } from '../scripts/preferences';
import { addRun } from '../scripts/history';
import { celebrate, closeMenu, initShell, setRunning, tabRestarts } from '../scripts/shell';
import { readSaved, save } from '../scripts/storage';
import { Effects } from './fx';
import type { Game, StartGame } from './game';

const GAMES: Record<string, () => Promise<{ start: StartGame }>> = {
  'bubble-pop': () => import('./bubble-pop'),
  'bubble-blow': () => import('./bubble-blow'),
  'falling-words': () => import('./falling-words'),
  'type-race': () => import('./type-race'),
  'time-bank': () => import('./time-bank'),
  'key-reflex': () => import('./key-reflex'),
  'one-mistake': () => import('./one-mistake'),
  'word-memory': () => import('./word-memory'),
};

type State = 'ready' | 'playing' | 'paused' | 'over';

const section = $('#game');
const id = section.dataset.game!;
const input = $<HTMLTextAreaElement>('#game-input');
const field = $('#field');
const play = $('#play');
const live = $('#game-live');
const words = [...new Set([...common.english, ...sentences.flatMap((sentence) => toWords(sentence, false))])].filter((word) => /^[a-z]{3,11}$/.test(word));
/** One character is always present in the field, so that a backspace is still reported when nothing was typed. */
const SENTINEL = ' ';
/** The end of a typing burst must not start the next game by accident. */
const SETTLE = 700;

const { start } = await GAMES[id]();
const fx = new Effects($('#arena'));
let state: State = 'ready';
let game: Game | undefined;
let best = readSaved().bests[gameKey(id)] ?? 0;
let played = 0;
let resumedAt = 0;
let lastFrame = 0;
let frameId = 0;
let endedAt = 0;
/** Counts games, so that a late effect of one that was restarted cannot touch the next. */
let turn = 0;

const clock = (): number => played + (state === 'playing' ? performance.now() - resumedAt : 0);

function show(next: State): void {
  state = next;
  section.dataset.state = next;
  $('#cover').hidden = next === 'playing';
  for (const name of ['ready', 'over', 'paused']) $(`#cover-${name}`).hidden = name !== next;
  play.textContent = { ready: 'play', playing: '', paused: 'carry on', over: 'play again' }[next];
  setRunning(next === 'playing');
}

function begin(): void {
  played = 0;
  const mine = ++turn;
  fx.reset();
  field.replaceChildren();
  $('#hud').replaceChildren();
  show('playing');
  resumedAt = performance.now();
  live.textContent = '';
  game = start({
    field,
    words,
    sentences,
    best,
    clock,
    hud: (figures) => {
      if (mine !== turn) return;
      const hud = $('#hud');
      while (hud.children.length < figures.length) {
        const entry = document.createElement('div');
        entry.append(document.createElement('dt'), document.createElement('dd'));
        hud.append(entry);
      }
      figures.forEach(([label, value], i) => {
        const [name, figure] = hud.children[i].children;
        if (name.textContent !== label) name.textContent = label;
        if (figure.textContent !== value) figure.textContent = value;
      });
    },
    sound: (ok) => mine === turn && playKey(ok),
    over: (score, note) => mine === turn && over(score, note),
    fx,
  });
  resume();
}

function resume(): void {
  if (state !== 'playing') show('playing');
  resumedAt = lastFrame = performance.now();
  resetInput();
  input.focus({ preventScroll: true });
  cancelAnimationFrame(frameId);
  frameId = requestAnimationFrame(frame);
}

function frame(now: number): void {
  if (state !== 'playing') return;
  // A long hiccup should not drop every word at once.
  const seconds = Math.min(0.1, Math.max(0, now - lastFrame) / 1000);
  lastFrame = now;
  game?.frame?.(seconds);
  if (state === 'playing') frameId = requestAnimationFrame(frame);
}

function pause(): void {
  if (state !== 'playing') return;
  played = clock();
  show('paused');
}

function over(score: number, note: string): void {
  if (state !== 'playing') return;
  endedAt = performance.now();
  played = clock();
  const record = score > best;
  $('#final-note').textContent = note;
  $('#final-best').textContent = !score ? '' : record ? (best ? `new best, up from ${best}` : 'your first score to beat') : `your best: ${best}`;
  if (record) {
    best = score;
    save((saved) => (saved.bests[gameKey(id)] = Math.max(score, saved.bests[gameKey(id)] ?? 0)));
  }
  show('over');
  countUp(score);
  if (record) celebrate(true);
  if (score) addRun({ kind: 'game', name: section.dataset.name!, score, unit: section.dataset.unit!, seconds: Math.round(played / 1000) });
  live.textContent = `Game over. ${score} ${section.dataset.unit}. ${note}`;
}

/** The score climbs to its value. The spoken result below never waits for it. */
function countUp(score: number): void {
  const label = $('#final-score');
  const from = performance.now();
  const step = (now: number): void => {
    const t = root.dataset.motion === 'reduced' ? 1 : Math.min(1, Math.max(0, now - from) / 600);
    label.textContent = String(Math.round(score * (1 - (1 - t) ** 3)));
    if (t < 1 && state === 'over') requestAnimationFrame(step);
  };
  step(from);
}

function advance(): void {
  if (state === 'paused') resume();
  else if (state === 'ready' || (state === 'over' && performance.now() - endedAt > SETTLE)) begin();
}

// ---------------------------------------------------------------- input

let seen = '';
function resetInput(): void {
  input.value = SENTINEL;
  input.setSelectionRange(1, 1);
  seen = '';
}

input.addEventListener('beforeinput', (event) => {
  if (/^insertFrom(Paste|Drop|Yank)|^insertReplacementText|^history/.test(event.inputType)) event.preventDefault();
});
input.addEventListener('input', (event) => {
  const composing = (event as InputEvent).isComposing;
  const erased = !input.value.startsWith(SENTINEL);
  const text = erased ? '' : input.value.slice(SENTINEL.length);
  // Android rewrites the whole word on every key, so only what changed since the last event counts.
  let shared = 0;
  while (shared < text.length && text[shared] === seen[shared]) shared++;
  const removed = erased ? Math.max(1, seen.length) : seen.length - shared;
  seen = text;
  if (!composing) resetInput();
  if (state !== 'playing') return;
  for (let i = 0; i < removed; i++) game?.erase?.();
  for (const character of text.slice(shared)) if (state === 'playing') game?.press(/\s/.test(character) ? ' ' : character.toLowerCase());
});
input.addEventListener('compositionend', resetInput);
input.addEventListener('blur', pause);
document.addEventListener('visibilitychange', () => document.hidden && pause());

play.addEventListener('click', advance);
$('#arena').addEventListener('pointerdown', (event) => {
  // Clicking the game must not take the keyboard away from it.
  if (state === 'playing') event.preventDefault();
});
document.addEventListener('keydown', (event) => {
  if (document.querySelector('dialog[open]') || event.metaKey || event.ctrlKey || event.altKey) return;
  if (event.key === 'Escape') {
    if (!closeMenu() && state !== 'ready') {
      turn++;
      show('ready');
      field.replaceChildren();
      $('#hud').replaceChildren();
    }
    return;
  }
  if (tabRestarts(event, input)) {
    event.preventDefault();
    if (event.repeat) return;
    begin();
    if (root.dataset.motion !== 'reduced') $('#arena').animate({ opacity: [0, 1], transform: ['scale(0.985)', 'none'] }, { duration: 420, easing: 'cubic-bezier(0.2, 0.7, 0.2, 1)' });
    return;
  }
  const idle = event.target === document.body || event.target === input;
  if (event.key === ' ' && idle && state !== 'playing') {
    event.preventDefault();
    if (!event.repeat) advance();
  }
});

// Phones cover the lower half of the page with their keyboard; the game keeps to what is left.
const viewport = window.visualViewport;
const fit = (): void => root.style.setProperty('--view', `${viewport!.height}px`);
if (viewport) {
  viewport.addEventListener('resize', fit);
  fit();
}

initShell({ beforeOpen: pause, busy: () => state === 'playing' });
if (matchMedia('(pointer: coarse)').matches) $('#play-hint').hidden = true;
