import { dayKey } from '../engine/Daily';
import { $, $$, root } from './dom';
import { previewSound, settings, updateSettings } from './preferences';
import { canFullscreen, keepFullscreen, toggleFullscreen } from './fullscreen';
import { readSaved } from './storage';
import './theme';

/** What the header and panels need to know about the page they sit on. */
export interface Host {
  /** Called before a panel covers the page. */
  beforeOpen?: () => void;
  /** Opens panels that only this page has. */
  open?: (panel: string) => Promise<void>;
  /** Hands the keyboard back to the page, after a panel closes or a header button was clicked. */
  refocus?: (closedPanel: boolean) => void;
  /** True while something is being typed against the clock. */
  busy?: () => boolean;
}

const touch = matchMedia('(pointer: coarse)').matches;
const moreButton = $('#more button');
const moreMenu = $('#more-menu');
let host: Host = {};

export function closeMenu(): boolean {
  if (moreMenu.hidden) return false;
  moreMenu.hidden = true;
  moreButton.setAttribute('aria-expanded', 'false');
  return true;
}

export async function openPanel(panel: string): Promise<void> {
  closeMenu();
  host.beforeOpen?.();
  if (panel === 'gallery') (await import('./gallery')).openGallery();
  else if (panel === 'settings') (await import('./settings-panel')).openSettings();
  else await host.open?.(panel);
}

export function initShell(page: Host): void {
  host = page;
  updateSettings({});
  for (const button of $$('[data-open]')) button.addEventListener('click', () => void openPanel(button.dataset.open!));
  for (const dialog of $$<HTMLDialogElement>('dialog')) {
    $('[data-close]', dialog).addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', (event) => event.target === dialog && event.clientX > dialog.clientWidth && dialog.close());
    dialog.addEventListener('close', () => host.refocus?.(true));
  }
  moreButton.addEventListener('click', () => {
    const today = readSaved().daily[dayKey(new Date())];
    $('#daily-note').textContent = today ? `done today: ${today.wpm} wpm` : "today's passage is waiting";
    moreMenu.hidden = !moreMenu.hidden;
    moreButton.setAttribute('aria-expanded', String(!moreMenu.hidden));
  });
  document.addEventListener('pointerdown', (event) => {
    if (!$('#more').contains(event.target as Node)) closeMenu();
  });

  $('#sound').addEventListener('click', () => {
    updateSettings({ sound: !settings.sound });
    // In the middle of a test a preview would sound like the last word being replayed.
    if (settings.sound && !host.busy?.()) void previewSound(3);
  });
  $('#artwork-toggle').addEventListener('click', () => updateSettings({ artwork: !settings.artwork }));
  const fullscreen = $('#fullscreen');
  fullscreen.hidden = !canFullscreen();
  fullscreen.addEventListener('click', toggleFullscreen);
  keepFullscreen(() => {
    closeMenu();
    host.beforeOpen?.();
  });
  // After a mouse click, hand the keyboard back so that typing and Tab carry on. Keyboard users keep their place.
  for (const id of ['#sound', '#artwork-toggle', '#fullscreen']) {
    $(id).addEventListener('click', (event) => event.detail && !touch && host.refocus?.(false));
  }
  // On the home page the artwork steps back once someone scrolls down to read.
  const main = $('main');
  if (main.dataset.scroll === 'home') main.addEventListener('scroll', () => root.toggleAttribute('data-reading', main.scrollTop > 80), { passive: true });
  document.addEventListener('pointermove', wakeCursor, { passive: true });

  // Decoration waits until the page is ready to use.
  const later = window.requestIdleCallback ?? ((task: () => void) => setTimeout(task, 400));
  later(() => void loadScene().then(({ startScene }) => startScene(), () => undefined));
}

/** The control last pressed with a mouse or finger. */
let clicked: Element | null = null;
document.addEventListener('pointerdown', (event) => (clicked = (event.target as Element).closest('button, a, select, summary')), { capture: true, passive: true });

/** Tab restarts from the page itself or from a control that was clicked. Reached by keyboard, a control keeps Tab for moving on. */
export function tabRestarts(event: KeyboardEvent, ...own: Element[]): boolean {
  if (event.key !== 'Tab' || event.shiftKey) return false;
  const target = event.target as Element;
  if (target === document.body || target === clicked || own.includes(target)) return true;
  clicked = null;
  return false;
}

const loadScene = () => import('./scene');

/** The theme's shapes burst past when a run ends. */
export const celebrate = (record: boolean): void => void loadScene().then((scene) => scene.celebrate(record), () => undefined);

/** Focus mode: the page dims everything but the text while this is on. */
export function setRunning(running: boolean): void {
  if (running) {
    root.dataset.running = '';
    $('main').scrollTop = 0;
  } else delete root.dataset.running;
  updateSettings({});
  wakeCursor();
}

// The pointer hides while typing and returns as soon as it moves.
let cursorTimer: ReturnType<typeof setTimeout> | undefined;
function wakeCursor(): void {
  delete root.dataset.quiet;
  clearTimeout(cursorTimer);
  if ('running' in root.dataset) cursorTimer = setTimeout(() => (root.dataset.quiet = ''), 1200);
}
