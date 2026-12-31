import { $ } from './dom';
import { makeBackup, restoreBackup } from './backup';
import { clearRuns, readRuns, type Run } from './history';
import { initShell } from './shell';

const PAGE = 25;
const HEIGHT = 230;
const MARGIN = { left: 40, right: 14, top: 14, bottom: 26 };
const filter = $<HTMLSelectElement>('#run-filter');
const chart = $('#progress-chart');
const spoken = $('#progress-live');
const tooltip = document.createElement('div');
tooltip.className = 'tooltip';
tooltip.hidden = true;
document.body.append(tooltip);

let runs = readRuns();
let shown = PAGE;
let selected = -1;
let points: Run[] = [];
let select: (index: number) => void = () => {};

const mean = (values: number[]): number => (values.length ? values.reduce((a, b) => a + b, 0) / values.length : 0);
const when = (at: number): string => new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }).format(at);
const percent = (value?: number): string => (value === undefined ? '' : `${value === 100 ? 100 : Math.floor(value)}%`);
const isGame = (run: Run): boolean => run.kind === 'game';

function chosen(): Run[] {
  const [type, name] = filter.value.split('|');
  return runs.filter((run) => (type === 'tests' ? !isGame(run) : run.name === name && isGame(run) === (type === 'game')));
}

function fillFilter(): void {
  const names = (games: boolean) => [...new Set(runs.filter((run) => isGame(run) === games).map((run) => run.name))].sort();
  const group = (label: string, type: string, items: string[]) => {
    if (!items.length) return [];
    const node = document.createElement('optgroup');
    node.label = label;
    node.append(...items.map((name) => new Option(name, `${type}|${name}`)));
    return [node];
  };
  filter.replaceChildren(new Option('all typing tests', 'tests'), ...group('one test', 'test', names(false)), ...group('one game', 'game', names(true)));
  // Someone who has only played games should not land on an empty page.
  if (!runs.some((run) => !isGame(run)) && filter.options.length > 1) filter.selectedIndex = 1;
}

function render(): void {
  $('#no-runs').hidden = runs.length > 0;
  $('#runs').hidden = !runs.length;
  $('#delete-runs').hidden = !runs.length;
  $('#export-runs').hidden = !runs.length;
  if (!runs.length) return;
  const list = chosen();
  const game = list.some(isGame);
  const unit = game ? list[0].unit! : 'wpm';
  const scores = list.map((run) => run.score);
  const minutes = list.reduce((sum, run) => sum + (run.seconds ?? 0), 0) / 60;
  const figures: [string, string][] = [
    [game ? 'games' : 'tests', String(list.length)],
    [`best ${unit}`, String(Math.max(0, ...scores))],
    ['last ten, average', String(Math.round(mean(scores.slice(-10))))],
    ...(game ? [] : [['accuracy', percent(mean(list.map((run) => run.accuracy ?? 0)))], ['time typed', minutes < 60 ? `${Math.round(minutes)} min` : `${(minutes / 60).toFixed(1)} h`]] as [string, string][]),
  ];
  $('#run-figures').replaceChildren(...figures.map(([label, value]) => {
    const entry = document.createElement('div');
    const [name, figure] = [document.createElement('dt'), document.createElement('dd')];
    name.textContent = label;
    figure.textContent = value;
    entry.append(name, figure);
    return entry;
  }));
  $('#progress-title').textContent = `${unit} over your last ${Math.min(200, list.length)} runs`;
  points = list.slice(-200);
  draw();

  const rows = [...list].reverse().slice(0, shown).map((run) => {
    const row = document.createElement('tr');
    for (const value of [when(run.at), run.name, String(run.score), percent(run.accuracy), percent(run.consistency)]) row.insertCell().textContent = value;
    return row;
  });
  $('#run-score').textContent = unit;
  $('#run-rows').replaceChildren(...rows);
  $('#run-table').toggleAttribute('data-game', game);
  $('#more-runs').hidden = shown >= list.length;
}

function draw(): void {
  selected = -1;
  tooltip.hidden = true;
  $('#progress').hidden = points.length < 2;
  const width = chart.clientWidth;
  if (points.length < 2 || !width) return;
  const node = (tag: string, attributes: Record<string, string | number>, text = '') => {
    const element = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, String(value));
    element.textContent = text;
    return element;
  };
  const peak = Math.max(1, ...points.map((run) => run.score));
  const step = [1, 2, 5, 10, 20, 25, 50, 100, 200, 500, 1000].find((s) => peak / s <= 4) ?? Math.ceil(peak / 4000) * 1000;
  const top = Math.ceil(peak / step) * step;
  const base = HEIGHT - MARGIN.bottom;
  const x = (i: number) => MARGIN.left + (i / (points.length - 1)) * (width - MARGIN.left - MARGIN.right);
  const y = (score: number) => base - (score / top) * (base - MARGIN.top);
  const picture = node('svg', { viewBox: `0 0 ${width} ${HEIGHT}`, height: HEIGHT, 'aria-hidden': 'true' });
  for (let score = 0; score <= top; score += step) {
    picture.append(node('line', { class: 'grid', x1: MARGIN.left, x2: width - MARGIN.right, y1: y(score), y2: y(score) }), node('text', { x: MARGIN.left - 8, y: y(score) + 4, 'text-anchor': 'end' }, String(score)));
  }
  const line = points.map((run, i) => `${x(i)},${y(run.score)}`).join('L');
  picture.append(node('path', { class: 'area', d: `M${x(0)},${base}L${line}L${x(points.length - 1)},${base}Z` }), node('path', { class: 'line', pathLength: 1, d: `M${line}` }));
  if (points.length <= 30) picture.append(...points.map((run, i) => node('circle', { class: 'dot', r: 4, cx: x(i), cy: y(run.score) })));
  picture.append(node('text', { x: MARGIN.left, y: HEIGHT - 4 }, when(points[0].at)), node('text', { x: width - MARGIN.right, y: HEIGHT - 4, 'text-anchor': 'end' }, when(points.at(-1)!.at)));
  const cross = node('line', { class: 'cross', y1: MARGIN.top, y2: base, visibility: 'hidden' });
  const dot = node('circle', { class: 'dot', r: 6, visibility: 'hidden' });
  picture.append(cross, dot);
  chart.replaceChildren(picture);

  select = (index) => {
    selected = index;
    const run = points[index];
    for (const mark of [cross, dot]) mark.setAttribute('visibility', run ? 'visible' : 'hidden');
    tooltip.hidden = !run;
    if (!run) return;
    for (const name of ['x1', 'x2']) cross.setAttribute(name, String(x(index)));
    dot.setAttribute('cx', String(x(index)));
    dot.setAttribute('cy', String(y(run.score)));
    const lines = [`${run.score} ${run.unit ?? 'wpm'}`, run.accuracy === undefined ? '' : `${percent(run.accuracy)} accuracy`, run.name, when(run.at)].filter(Boolean);
    tooltip.replaceChildren(...lines.map((text, i) => Object.assign(document.createElement(i ? 'div' : 'strong'), { textContent: text })));
    const box = chart.getBoundingClientRect();
    const size = tooltip.getBoundingClientRect();
    const left = Math.min(innerWidth - size.width - 8, Math.max(8, box.left + x(index) - size.width / 2));
    const above = box.top + y(run.score) - size.height - 14;
    tooltip.style.transform = `translate(${left}px, ${above > 8 ? above : box.top + y(run.score) + 18}px)`;
    spoken.textContent = document.activeElement === chart ? lines.join(', ') : '';
  };
  picture.addEventListener('pointermove', (event) => {
    const at = (event as PointerEvent).clientX - chart.getBoundingClientRect().left;
    const share = (at - MARGIN.left) / (width - MARGIN.left - MARGIN.right);
    select(Math.min(points.length - 1, Math.max(0, Math.round(share * (points.length - 1)))));
  });
}

chart.addEventListener('pointerleave', () => select(-1));
chart.addEventListener('blur', () => select(-1));
chart.addEventListener('keydown', (event) => {
  const move = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
  if (!move) return;
  event.preventDefault();
  select(selected < 0 ? points.length - 1 : Math.min(points.length - 1, Math.max(0, selected + move)));
});
$('main').addEventListener('scroll', () => select(-1), { passive: true });
let drawn = 0;
new ResizeObserver(() => {
  if (chart.clientWidth === drawn) return;
  drawn = chart.clientWidth;
  draw();
}).observe(chart);

filter.addEventListener('change', () => {
  shown = PAGE;
  render();
});
$('#more-runs').addEventListener('click', () => {
  shown += PAGE * 2;
  render();
});
$('#export-runs').addEventListener('click', () => {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([makeBackup()], { type: 'application/json' }));
  link.download = 'typingturbo-backup.json';
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
});
const picker = $<HTMLInputElement>('#backup-file');
$('#import-runs').addEventListener('click', () => picker.click());
picker.addEventListener('change', async () => {
  const file = picker.files?.[0];
  picker.value = ''; // the same file can be chosen again
  if (!file) return;
  const added = restoreBackup(await file.text().catch(() => ''));
  $('#backup-note').textContent = added === undefined ? 'That file is not a TypingTurbo backup.' : added ? `${added} ${added === 1 ? 'result' : 'results'} restored.` : 'Everything in that file is already here.';
  runs = readRuns();
  fillFilter();
  render();
});
const remove = $('#delete-runs');
const arm = (armed: boolean): void => {
  remove.toggleAttribute('data-armed', armed);
  remove.textContent = armed ? 'yes, delete all results' : 'delete all results';
};
remove.addEventListener('click', () => {
  if (!('armed' in remove.dataset)) return arm(true);
  if (!clearRuns()) return void (remove.textContent = 'could not delete');
  arm(false);
  runs = [];
  render();
});
remove.addEventListener('blur', () => arm(false));

initShell({});
fillFilter();
render();
