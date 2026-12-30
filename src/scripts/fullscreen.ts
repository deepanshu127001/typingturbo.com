import { $, $$, root } from './dom';

/**
 * Browsers leave full screen whenever a new page loads. So while the site is
 * full screen, the page that owns it stays put and shows the next page in a
 * frame that fills it. The address bar is kept in step for when it returns.
 */
const owner: Document = (() => {
  try {
    return window.top!.document;
  } catch {
    return document; // embedded in somebody else's page
  }
})();
const framed = owner !== document;

export const canFullscreen = (): boolean => owner.fullscreenEnabled;
export const toggleFullscreen = (): void => void (owner.fullscreenElement ? owner.exitFullscreen() : owner.documentElement.requestFullscreen());

export function keepFullscreen(beforeLeaving: () => void): void {
  document.addEventListener('click', (event) => {
    if (event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = (event.target as Element).closest<HTMLAnchorElement>('a[href]');
    if (!link || link.target || link.download || link.origin !== location.origin) return;
    if (link.hash && link.pathname === location.pathname) return;
    const full = Boolean(owner.fullscreenElement);
    if (framed === full) return; // a frame moves on by itself, and a page outside full screen just loads
    event.preventDefault();
    if (framed) window.top!.location.href = link.href;
    else {
      beforeLeaving();
      openFrame(link.href);
    }
  });
}

function openFrame(address: string): void {
  const frame = document.createElement('iframe');
  frame.className = 'page-frame';
  frame.title = 'TypingTurbo';
  frame.allow = 'autoplay; clipboard-write';
  frame.src = address;
  frame.addEventListener('load', () => {
    const page = frame.contentWindow!;
    // The page underneath stops drawing and leaves the tab order.
    root.dataset.framed = '';
    for (const dialog of $$<HTMLDialogElement>('dialog[open]')) dialog.close();
    follow(frame);
    page.focus();
  });
  document.body.append(frame);
  document.addEventListener('fullscreenchange', () => follow($<HTMLIFrameElement>('.page-frame')));
}

function follow(frame: HTMLIFrameElement): void {
  const page = frame.contentWindow!;
  if (page.location.origin !== location.origin) return;
  history.replaceState(null, '', page.location.href);
  document.title = page.document.title;
}
