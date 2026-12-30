import { THEMES, type Theme, type ThemeCategory } from '../config/themes';
import { $, $$ } from './dom';
import { applyTheme, currentTheme, previewTheme, revertTheme, themeUrl } from './theme';

const dialog = $<HTMLDialogElement>('#gallery');
const grid = $('#theme-grid');
const search = $<HTMLInputElement>('#theme-search');
const HOVER_DELAY = 160;

let selected: Theme = currentTheme();
let category: ThemeCategory | 'all' = 'all';
let hoverTimer: ReturnType<typeof setTimeout> | undefined;

const tiles = new Map(THEMES.map((theme) => [theme.id, createTile(theme)]));
grid.append(...tiles.values());

search.addEventListener('input', filter);
search.addEventListener('keydown', (event) => {
  if (event.key === 'ArrowDown') {
    event.preventDefault();
    visible()[0]?.focus();
  } else if (event.key === 'Enter') {
    event.preventDefault();
    const only = visible();
    if (only.length && search.value) only[0].click();
  }
});

for (const button of $$('[data-category]', dialog)) {
  button.addEventListener('click', () => {
    category = button.dataset.category as typeof category;
    for (const other of $$('[data-category]', dialog)) other.setAttribute('aria-pressed', String(other === button));
    filter();
  });
}

grid.addEventListener('keydown', (event) => {
  const list = visible();
  const index = list.indexOf(document.activeElement as HTMLElement);
  const columns = getComputedStyle(grid).gridTemplateColumns.split(' ').length;
  const steps: Record<string, number> = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: columns, ArrowUp: -columns };
  if (index === -1) return;
  let next: HTMLElement | undefined;
  if (event.key in steps) next = list[index + steps[event.key]];
  else if (event.key === 'Home') next = list[0];
  else if (event.key === 'End') next = list.at(-1);
  else return;
  event.preventDefault();
  if (next) next.focus();
  else if (event.key === 'ArrowUp') search.focus();
});

$('#theme-random').addEventListener('click', () => {
  const pool = visible().filter((tile) => tile.dataset.id !== selected.id);
  const tile = pool[Math.floor(Math.random() * pool.length)];
  if (!tile) return;
  select(THEMES.find((t) => t.id === tile.dataset.id)!);
  tile.scrollIntoView({ block: 'nearest' });
});

$('#theme-copy').addEventListener('click', async ({ currentTarget }) => {
  const button = currentTarget as HTMLElement;
  const copied = await navigator.clipboard.writeText(themeUrl(selected)).then(() => true, () => false);
  button.textContent = copied ? 'copied' : 'copy failed';
  setTimeout(() => (button.textContent = 'copy link'), 1600);
});

$('#theme-apply').addEventListener('click', () => commit(selected));
dialog.addEventListener('close', () => {
  clearTimeout(hoverTimer);
  revertTheme(); // does nothing when the shown theme was applied
});

export function openGallery(): void {
  select(currentTheme());
  dialog.showModal();
  search.focus();
  tiles.get(selected.id)?.scrollIntoView({ block: 'nearest' });
}

function select(theme: Theme, artDelay = 0): void {
  selected = theme;
  for (const [id, tile] of tiles) {
    tile.setAttribute('aria-selected', String(id === theme.id));
    tile.tabIndex = id === theme.id ? 0 : -1;
  }
  $('#theme-preview').textContent = theme.name;
  previewTheme(theme, artDelay);
}

function commit(theme: Theme): void {
  clearTimeout(hoverTimer);
  applyTheme(theme);
  dialog.close();
}

function visible(): HTMLElement[] {
  return [...tiles.values()].filter((tile) => !tile.hidden);
}

function filter(): void {
  const query = search.value.trim().toLowerCase();
  for (const theme of THEMES) {
    const matches = `${theme.name} ${theme.category}`.toLowerCase().replace('’', "'").includes(query.replace('’', "'"));
    tiles.get(theme.id)!.hidden = !(matches && (category === 'all' || theme.category === category));
  }
  const list = visible();
  $('#theme-empty').hidden = list.length > 0;
  // One tile must stay reachable with Tab even when the selected one is filtered out.
  if (list.length && !list.some((tile) => tile.tabIndex === 0)) list[0].tabIndex = 0;
}

function createTile(theme: Theme): HTMLElement {
  const tile = document.createElement('button');
  tile.type = 'button';
  tile.className = 'thumb text-left';
  tile.dataset.id = theme.id;
  tile.tabIndex = -1;
  tile.setAttribute('role', 'option');

  const frame = document.createElement('span');
  frame.className = 'thumb-image block';
  frame.dataset.theme = theme.id;
  const image = new Image(480, 300);
  image.loading = 'lazy';
  image.decoding = 'async';
  image.alt = '';
  image.src = theme.thumbnail;
  image.addEventListener('error', () => image.remove());
  frame.append(image);

  const bar = document.createElement('span');
  bar.className = 'thumb-bar mt-2.5 block';
  bar.dataset.theme = theme.id;
  const name = document.createElement('span');
  name.className = 'mt-1.5 block text-sm';
  name.textContent = theme.name;
  tile.append(frame, bar, name);

  tile.addEventListener('pointerenter', (event) => {
    if (event.pointerType === 'touch') return;
    clearTimeout(hoverTimer);
    hoverTimer = setTimeout(() => select(theme), HOVER_DELAY);
  });
  tile.addEventListener('pointerleave', () => clearTimeout(hoverTimer));
  tile.addEventListener('focus', () => select(theme, HOVER_DELAY));
  tile.addEventListener('click', () => commit(theme));
  return tile;
}
