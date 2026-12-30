import { DEFAULT_THEME_ID, findTheme, type Theme } from '../config/themes';
import { $, root } from './dom';
import { save } from './storage';

const layer = $('#artwork');
const label = $('#theme-name');
let applied = findTheme(root.dataset.theme) ?? findTheme(DEFAULT_THEME_ID)!;
let shown = applied;
let artTimer: ReturnType<typeof setTimeout> | undefined;

label.textContent = applied.name;

export const currentTheme = (): Theme => applied;

/** Shows a theme without committing to it. Colours change at once; artwork follows when it has loaded. */
export function previewTheme(theme: Theme, artDelay = 0): void {
  if (theme.id === shown.id) return;
  shown = theme;
  root.dataset.theme = theme.id;
  label.textContent = theme.name;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme.background);
  clearTimeout(artTimer);
  artTimer = setTimeout(() => void swapArtwork(theme), artDelay);
}

export function applyTheme(theme: Theme): void {
  previewTheme(theme);
  applied = theme;
  save((saved) => (saved.theme = theme.id));
  const url = new URL(location.href);
  if (url.pathname.startsWith('/theme/')) url.pathname = `/theme/${theme.id}`;
  else if (theme.id === DEFAULT_THEME_ID) url.searchParams.delete('theme');
  else url.searchParams.set('theme', theme.id);
  history.replaceState(null, '', url);
}

export const revertTheme = (): void => previewTheme(applied);

export const themeUrl = (theme: Theme): string => new URL(`/theme/${theme.id}`, location.origin).href;

async function swapArtwork(theme: Theme): Promise<void> {
  const next = document.createElement('div');
  next.className = 'art';
  next.dataset.theme = theme.id;
  next.dataset.entering = '';

  const size = matchMedia('(max-width: 1023px)').matches ? 800 : 1600;
  const image = new Image();
  image.src = `${theme.wallpaper}-${size}.avif`;
  // If the artwork is missing the theme still works as colours alone.
  await image.decode().catch(() => undefined);
  if (shown !== theme) return;

  const old = [...layer.children];
  layer.append(next);
  void next.offsetWidth;
  next.dataset.shown = '';
  delete next.dataset.entering;
  for (const element of old as HTMLElement[]) {
    element.dataset.shown = '';
    element.dataset.entering = '';
  }
  setTimeout(() => old.forEach((element) => element.remove()), 650);
}
