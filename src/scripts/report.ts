import type { Language } from '../config/modes';
import { mostMissed, slowest, type Analysis, type KeyStat, type Moment, type Targets, type WordStat } from '../engine/Analysis';
import { $, $$ } from './dom';

export interface Exercises {
  paragraph: string[];
  drill: string[];
}

export interface Report {
  analysis: Analysis;
  exercises: Exercises | null;
  /** What the run was practising, with the analysis that led to it. */
  practised?: { targets: Targets; before: Analysis };
  language: Language;
  raw: number;
}

type Heat = 'mistakes' | 'pace';

const ROWS: Record<Language, string[]> = {
  english: ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'],
  spanish: ['qwertyuiop', 'asdfghjklñ', 'zxcvbnm'],
  german: ['qwertzuiopü', 'asdfghjklöä', 'yxcvbnmß'],
};
const HEIGHT = { plot: 170, gap: 14, strip: 30, axis: 24 };
const MARGIN = { left: 40, right: 12, top: 10 };

const report = $('#report');
const chart = $('#timeline-chart');
const live = $('#timeline-live');
const tables = $('#tables');
const tooltip = document.createElement('div');
tooltip.className = 'tooltip';
tooltip.hidden = true;
document.body.append(tooltip);

let current: Report | undefined;
let heat: Heat = 'mistakes';
let selected = -1;
let select: (index: number) => void = () => {};

export function renderReport(next: Report): void {
  current = next;
  selected = -1;
  hideTooltip();
  heat = next.analysis.mistakes ? 'mistakes' : 'pace';
  report.hidden = false;
  tables.hidden = false;
  renderSuggestion(next);
  renderTimeline();
  renderKeyboard();
  renderBars(next.analysis);
  renderWords(next.analysis.words);
  renderTables(next.analysis);
}

// ---------------------------------------------------------------- suggestion

function renderSuggestion({ analysis, exercises, practised }: Report): void {
  const { targets } = analysis;
  $('#suggestion').hidden = !targets || !exercises;
  if (!targets || !exercises) return;
  $('#suggestion-reason').textContent = reason(analysis, targets);

  const progress = $('#suggestion-progress');
  progress.textContent = practised ? describeProgress(practised, analysis) : '';
  progress.hidden = !progress.textContent;

  for (const id of ['paragraph', 'drill'] as const) {
    const block = $(`[data-exercise=${id}]`);
    block.hidden = !exercises[id].length;
    $('.exercise-count', block).textContent = tallies(exercises[id].join(' '), targets);
    $('.exercise-text', block).replaceChildren(...highlight(exercises[id].join(' '), targets));
  }
}

function reason({ keys, pairs }: Analysis, targets: Targets): string {
  if (targets.basis === 'speed') return `No mistakes this time. These lean on what slowed you down: ${list([...targets.keys, ...targets.pairs])}.`;
  const times = (stats: KeyStat[], key: string) => {
    const { mistakes, attempts } = stats.find((s) => s.key === key)!;
    return `${name(key)} (${mistakes} of ${attempts})`;
  };
  const missed = [...targets.keys.map((key) => times(keys, key)), ...targets.pairs.map((pair) => times(pairs, pair))];
  return missed.length ? `Built around what you missed: ${list(missed)}.` : `Built around the words you added letters to: ${list(targets.words)}.`;
}

function describeProgress({ targets, before }: NonNullable<Report['practised']>, after: Analysis): string {
  const find = (a: Analysis, key: string) => a.keys.find((s) => s.key === key);
  const parts = targets.keys.flatMap((key) => {
    const [was, is] = [find(before, key), find(after, key)];
    if (!was || !is) return [];
    if (targets.basis === 'speed') return was.pace && is.pace ? [`${name(key)} ${Math.round(was.pace)} to ${Math.round(is.pace)} ms`] : [];
    return [`${name(key)} missed ${was.mistakes} of ${was.attempts} before, ${is.mistakes} of ${is.attempts} now`];
  });
  return parts.length ? `After that exercise: ${parts.join('; ')}.` : '';
}

/** Shows that an exercise really holds what it promises, such as "l 43 times, e 67 times". */
function tallies(text: string, { keys, pairs }: Targets): string {
  const lower = text.toLowerCase();
  return [...keys, ...pairs].map((part) => [part, lower.split(part).length - 1] as const).filter(([, times]) => times).map(([part, times]) => `${name(part)} ${times === 1 ? 'once' : `${times} times`}`).join(', ');
}

/** Underlines the letters an exercise was chosen for. */
function highlight(text: string, { keys, pairs }: Targets): Node[] {
  const parts = [...pairs, ...keys].map((part) => part.replace(/[\\^$.*+?()[\]{}|/]/g, '\\$&'));
  if (!parts.length) return [new Text(text)];
  return text.split(new RegExp(`(${parts.join('|')})`, 'giu')).map((piece, i) => (i % 2 ? mark(piece) : new Text(piece)));
}

// ---------------------------------------------------------------- timeline

function renderTimeline(): void {
  if (!current) return;
  const { analysis: { timeline }, raw } = current;
  $('#timeline').hidden = timeline.length < 3;
  const width = chart.clientWidth;
  if (timeline.length < 3 || !width) return;

  const end = timeline.at(-1)!.to;
  const peak = Math.max(...timeline.map((m) => m.smooth), raw);
  const step = [10, 20, 25, 50, 100, 200].find((s) => peak / s <= 4) ?? 500;
  const top = Math.max(step, Math.ceil(peak / step) * step);
  const right = width - MARGIN.right;
  const base = MARGIN.top + HEIGHT.plot;
  const stripBase = base + HEIGHT.gap + HEIGHT.strip;
  const x = (seconds: number) => MARGIN.left + (seconds / end) * (right - MARGIN.left);
  const y = (wpm: number) => base - (wpm / top) * HEIGHT.plot;
  const middle = (m: Moment) => x((m.from + m.to) / 2);
  const height = stripBase + HEIGHT.axis;
  const picture = svg('svg', { viewBox: `0 0 ${width} ${height}`, height, 'aria-hidden': 'true' });

  for (let wpm = 0; wpm <= top; wpm += step) {
    picture.append(svg('line', { class: 'grid', x1: MARGIN.left, x2: right, y1: y(wpm), y2: y(wpm) }));
    picture.append(label(String(wpm), MARGIN.left - 8, y(wpm) + 4, 'end'));
  }
  const points = timeline.map((m) => `${middle(m)},${y(m.smooth)}`);
  picture.append(svg('path', { class: 'area', d: `M${middle(timeline[0])},${base}L${points.join('L')}L${middle(timeline.at(-1)!)},${base}Z` }));
  picture.append(svg('line', { class: 'average', x1: MARGIN.left, x2: right, y1: y(raw), y2: y(raw) }));
  picture.append(svg('path', { class: 'line', pathLength: 1, d: `M${points.join('L')}` }));
  // Written near the baseline, where neither the line nor the average normally runs.
  picture.append(label(`dashed: average ${Math.round(raw)}`, right, base - 8, 'end'));

  const most = Math.max(1, ...timeline.map((m) => m.mistakes));
  picture.append(svg('line', { class: 'grid', x1: MARGIN.left, x2: right, y1: stripBase, y2: stripBase }));
  for (const m of timeline) {
    if (!m.mistakes) continue;
    const bar = Math.min(12, Math.max(2, x(m.to) - x(m.from) - 2));
    const tall = (m.mistakes / most) * HEIGHT.strip;
    picture.append(svg('path', { class: 'mistake', d: column(middle(m) - bar / 2, stripBase, bar, tall) }));
  }
  const every = [1, 2, 5, 10, 15, 30, 60, 120, 300, 600].find((s) => end / s <= Math.max(3, width / 90)) ?? 900;
  for (let s = 0; s <= end; s += every) picture.append(label(`${s}s`, x(s), height - 6, 'middle'));

  const cross = svg('line', { class: 'cross', y1: MARGIN.top, y2: stripBase, visibility: 'hidden' });
  const dot = svg('circle', { class: 'dot', r: 5, visibility: 'hidden' });
  picture.append(cross, dot);
  chart.replaceChildren(picture);

  select = (index) => {
    selected = index;
    const m = timeline[index];
    for (const element of [cross, dot]) element.setAttribute('visibility', m ? 'visible' : 'hidden');
    if (!m) return hideTooltip();
    cross.setAttribute('x1', String(middle(m)));
    cross.setAttribute('x2', String(middle(m)));
    dot.setAttribute('cx', String(middle(m)));
    dot.setAttribute('cy', String(y(m.smooth)));
    const box = chart.getBoundingClientRect();
    const lines = [`${Math.round(m.smooth)} wpm`, plural(m.mistakes, 'mistake'), `${seconds(m.from)} to ${seconds(m.to)}s`, m.words];
    showTooltip(lines, box.left + middle(m), box.top + y(m.smooth));
    live.textContent = document.activeElement === chart ? lines.join(', ') : '';
  };

  picture.addEventListener('pointermove', (event) => {
    const at = event.clientX - chart.getBoundingClientRect().left;
    const nearest = timeline.reduce((best, m, i) => (Math.abs(middle(m) - at) < Math.abs(middle(timeline[best]) - at) ? i : best), 0);
    select(nearest);
  });
}

chart.addEventListener('pointerleave', () => select(-1));
chart.addEventListener('blur', () => select(-1));
chart.addEventListener('keydown', (event) => {
  const move = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
  if (!move || !current) return;
  event.preventDefault();
  select(Math.min(current.analysis.timeline.length - 1, Math.max(0, selected + move)));
});
let drawnWidth = 0;
new ResizeObserver(() => {
  if (report.hidden || chart.clientWidth === drawnWidth) return;
  drawnWidth = chart.clientWidth;
  renderTimeline();
}).observe(chart);
$('main').addEventListener('scroll', () => select(-1), { passive: true });

// ---------------------------------------------------------------- keyboard

function renderKeyboard(): void {
  const { analysis: { keys }, language } = current!;
  const stats = new Map(keys.map((s) => [s.key, s]));
  const rows = ROWS[language].map((row) => [...row]);
  const placed = new Set(rows.flat());
  const others = [...stats.keys()].filter((key) => key !== ' ' && !placed.has(key)).sort();
  // Digits get their row when used; other marks and accents sit at the end of the bottom row.
  if (others.some(isDigit)) rows.unshift([...'1234567890']);
  rows.at(-1)!.push(...others.filter((key) => !isDigit(key)).slice(0, 5));
  rows.push([' ']);

  const paces = keys.flatMap((s) => (s.pace === null ? [] : [s.pace]));
  const [fast, slow] = [Math.min(...paces), Math.max(...paces)];
  const worst = Math.max(0, ...keys.map(missRate));
  const level = (s: KeyStat): number => {
    if (heat === 'mistakes') return worst ? missRate(s) / worst : 0;
    return s.pace === null || slow === fast ? 0 : (s.pace - fast) / (slow - fast);
  };

  const colour = heat === 'mistakes' ? 'var(--error)' : 'var(--accent)';
  const board = $('#keyboard');
  const lettersFrom = rows.length - 4;
  board.replaceChildren(
    ...rows.map((row, i) => {
      const line = document.createElement('div');
      const indent = row[0] === ' ' ? 2.2 : Math.max(0, i - lettersFrom) * 0.35;
      line.style.marginLeft = `calc(var(--key) * ${indent})`;
      line.append(
        ...row.map((key) => {
          const cell = document.createElement('span');
          const stat = stats.get(key);
          cell.className = 'key';
          cell.textContent = key === ' ' ? 'space' : key;
          if (key === ' ') cell.dataset.space = '';
          if (!stat) cell.dataset.unused = '';
          else {
            cell.style.setProperty('--heat', colour);
            // Half strength at most, so the letter stays readable on every theme.
            cell.style.setProperty('--level', `${5 + level(stat) * 45}%`);
            hover(cell, () => describe(stat));
          }
          return cell;
        }),
      );
      return line;
    }),
  );

  const scale = $('#heat-scale');
  scale.style.setProperty('--heat', colour);
  const [low, high] = $$('span', scale);
  const flat = heat === 'mistakes' ? !worst : !paces.length;
  $('i', scale).hidden = flat;
  low.textContent = flat ? (heat === 'mistakes' ? 'no keys missed' : 'not enough typing to measure pace') : heat === 'mistakes' ? 'never missed' : `${Math.round(fast)} ms`;
  high.textContent = flat ? '' : heat === 'mistakes' ? `missed ${Math.round(worst * 100)}% of the time` : `${Math.round(slow)} ms`;
  for (const button of $$('[data-heat]')) button.setAttribute('aria-pressed', String(button.dataset.heat === heat));
}

for (const button of $$('[data-heat]')) {
  button.addEventListener('click', () => {
    heat = button.dataset.heat as Heat;
    renderKeyboard();
  });
}

// ---------------------------------------------------------------- lists

function renderBars({ keys, pairs, pace }: Analysis): void {
  const typical = pace === null ? '' : `ms per key, your median is ${Math.round(pace)}`;
  fillBars('#missed-keys', 'mistakes', mostMissed(keys), (s) => s.mistakes, 'No keys missed.');
  fillBars('#slow-keys', typical, slowest(keys), (s) => s.pace!, 'Not enough typing to tell.');
  fillBars('#slow-pairs', typical && 'ms for the second key', slowest(pairs), (s) => s.pace!, 'No pair came up often enough.');
}

function fillBars(selector: string, unit: string, stats: KeyStat[], value: (s: KeyStat) => number, empty: string): void {
  const block = $(selector);
  const shown = stats.slice(0, 5);
  const largest = Math.max(...shown.map(value));
  $('[data-unit]', block).textContent = shown.length ? unit : empty;
  $('ol', block).replaceChildren(
    ...shown.map((stat) => {
      const row = document.createElement('li');
      row.className = 'bar-row';
      if (selector === '#missed-keys') row.dataset.mistakes = '';
      const track = document.createElement('div');
      const bar = document.createElement('i');
      bar.style.display = 'block';
      bar.style.width = `${(value(stat) / largest) * 100}%`;
      track.append(bar);
      row.append(text('span', name(stat.key)), track, text('span', String(Math.round(value(stat)))));
      hover(row, () => describe(stat));
      return row;
    }),
  );
}

function renderWords(words: WordStat[]): void {
  $('#trouble').hidden = !words.length;
  $('#trouble ul').replaceChildren(
    ...words.slice(0, 8).map(({ word, slips, extra }) => {
      const row = document.createElement('li');
      row.className = 'flex items-baseline justify-between gap-4 py-1.5';
      const missed = new Set(slips.map((s) => s.position));
      const shown = document.createElement('span');
      shown.className = 'trouble-word min-w-0 text-lg break-words';
      shown.append(...[...word].map((letter, i) => (missed.has(i) ? mark(letter) : new Text(letter))));
      const notes = slips.slice(0, 2).map(({ expected, typed }) => (typed === ' ' ? `skipped ${expected}` : `${typed} for ${expected}`));
      if (slips.length > 2) notes.push(`${slips.length - 2} more`);
      if (extra) notes.push('extra letters');
      const note = text('span', notes.join(', '));
      note.className = 'shrink-0 text-right text-sm text-muted';
      row.append(shown, note);
      return row;
    }),
  );
}

function renderTables({ timeline, keys, pairs }: Analysis): void {
  const stat = (s: KeyStat) => [name(s.key), s.attempts, s.mistakes, s.pace === null ? 'n/a' : Math.round(s.pace)];
  const byName = (a: KeyStat, b: KeyStat) => a.key.localeCompare(b.key);
  $('div', tables).replaceChildren(
    table('keys', ['key', 'typed', 'missed', 'ms'], [...keys].sort(byName).map(stat)),
    table('over time', ['seconds', 'wpm', 'mistakes'], timeline.map((m) => [`${seconds(m.from)} to ${seconds(m.to)}`, Math.round(m.smooth), m.mistakes])),
    table('slowest pairs', ['pair', 'typed', 'missed', 'ms'], slowest(pairs).slice(0, 20).map(stat)),
  );
}

function table(caption: string, head: string[], rows: (string | number)[][]): HTMLTableElement {
  const element = document.createElement('table');
  element.createCaption().textContent = caption;
  const header = element.createTHead().insertRow();
  for (const title of head) {
    const cell = text('th', title);
    cell.setAttribute('scope', 'col');
    header.append(cell);
  }
  const body = element.createTBody();
  for (const values of rows) {
    const row = body.insertRow();
    for (const value of values) row.insertCell().textContent = String(value);
  }
  return element;
}

// ---------------------------------------------------------------- helpers

const missRate = (s: KeyStat): number => s.mistakes / s.attempts;
const isDigit = (key: string): boolean => /^\d$/.test(key);
const name = (key: string): string => (key === ' ' ? 'space' : key);
const seconds = (value: number): string => String(Number(value.toFixed(1)));
const plural = (count: number, noun: string): string => `${count} ${noun}${count === 1 ? '' : 's'}`;
const list = (items: string[]): string => (items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`);

function describe(s: KeyStat): string[] {
  const lines = [name(s.key), `missed ${s.mistakes} of ${s.attempts}`];
  if (s.pace !== null) lines.push(`${Math.round(s.pace)} ms`);
  const typed = s.instead.filter((key) => key !== ' ');
  if (typed.length) lines.push(`typed ${list(typed.slice(0, 3))} instead`);
  if (s.instead.includes(' ')) lines.push('skipped');
  return lines;
}

function hover(element: HTMLElement, lines: () => string[]): void {
  element.addEventListener('pointerenter', () => {
    const box = element.getBoundingClientRect();
    showTooltip(lines(), box.left + box.width / 2, box.top);
  });
  element.addEventListener('pointerleave', hideTooltip);
}

function showTooltip([lead, ...rest]: string[], x: number, y: number): void {
  tooltip.replaceChildren(text('strong', lead), ...rest.filter(Boolean).map((line) => text('div', line)));
  tooltip.hidden = false;
  const { width, height } = tooltip.getBoundingClientRect();
  const left = Math.min(innerWidth - width - 8, Math.max(8, x - width / 2));
  const top = y - height - 12 < 8 ? y + 48 : y - height - 12;
  tooltip.style.transform = `translate(${left}px, ${top}px)`;
}

export function hideTooltip(): void {
  tooltip.hidden = true;
}

function text(tag: string, content: string): HTMLElement {
  const element = document.createElement(tag);
  element.textContent = content;
  return element;
}

const mark = (content: string): HTMLElement => text('mark', content);

function svg(tag: string, attributes: Record<string, string | number>): SVGElement {
  const element = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [key, value] of Object.entries(attributes)) element.setAttribute(key, String(value));
  return element;
}

function label(content: string, x: number, y: number, anchor: string): SVGElement {
  const element = svg('text', { x, y, 'text-anchor': anchor });
  element.textContent = content;
  return element;
}

/** A column with a rounded top and a square foot. */
function column(x: number, base: number, width: number, height: number): string {
  const r = Math.min(4, width / 2, height);
  return `M${x},${base}v${r - height}q0,${-r} ${r},${-r}h${width - 2 * r}q${r},0 ${r},${r}v${height - r}Z`;
}
