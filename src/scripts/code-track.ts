import { codeWords, type Snippet } from '../engine/Code';
import { $, $$ } from './dom';
import type { Track } from './track';

const { language, snippets } = JSON.parse($('#track-data').textContent!) as { language: string; snippets: Snippet[] };
const picker = $<HTMLSelectElement>('#snippet');
let index = 0;
let reading = 0;
let started = false;

function choose(next: number): void {
  index = next % snippets.length;
  picker.value = String(index);
}

export const track: Track = {
  kind: 'code',
  config: { mode: 'words' },
  take() {
    // The page opens on the first snippet; after that every fresh test brings the next one.
    if (started) choose(index + 1);
    started = true;
    reading = index;
    return codeWords(snippets[index].code);
  },
  more() {
    reading = (reading + 1) % snippets.length;
    return codeWords(`\n${snippets[reading].code}`);
  },
  label: ({ mode, duration }) => (mode === 'time' ? `${language}, ${duration / 60} min` : `${language}: ${snippets[index].title}`),
  sentences: snippets.flatMap(({ code }) => code.split('\n').filter((line) => line.trim())),
  split: codeWords,
  connect(reload) {
    const jump = (next: number) => {
      choose(next);
      started = false;
      $('main').scrollTop = 0;
      reload();
    };
    picker.addEventListener('change', () => jump(Number(picker.value)));
    for (const button of $$('[data-snippet]')) button.addEventListener('click', () => jump(Number(button.dataset.snippet)));
  },
};
