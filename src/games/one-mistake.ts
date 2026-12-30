import { element, pickWord, type StartGame } from './game';

export const start: StartGame = ({ field, words, hud, sound, over, clock }) => {
  const line = element('p', 'ribbon', element('div', 'ribbon-window', field));
  const recent: string[] = [];
  let text = '';
  const spans: HTMLElement[] = [];
  let typed = 0;
  let complete = 0;
  let startedAt: number | undefined;

  function extend(): void {
    const word = pickWord(words, (candidate) => candidate.length <= 5 + Math.floor(complete / 10), recent);
    recent.push(word);
    if (recent.length > 12) recent.shift();
    for (const letter of `${word} `) spans.push(element('span', '', line, letter));
    text += `${word} `;
  }
  function show(): void {
    const minutes = startedAt === undefined ? 0 : (clock() - startedAt) / 60_000;
    hud([['words', String(complete)], ['wpm', String(minutes > 0.03 ? Math.round(typed / 5 / minutes) : 0)]]);
  }
  for (let i = 0; i < 14; i++) extend();
  spans[0].className = 'next';
  show();

  return {
    press(character) {
      const wanted = text[typed];
      // A space before the first letter is the tail of the key that started the game.
      if (!typed && character === ' ') return;
      startedAt ??= clock();
      const ok = character === wanted;
      sound(ok);
      if (!ok) {
        const from = text.lastIndexOf(' ', typed - 1) + 1;
        const word = text.slice(from, text.indexOf(' ', from));
        const name = (key: string) => (key === ' ' ? 'space' : `\u201c${key}\u201d`);
        return over(complete, `You pressed ${name(character)} where ${name(wanted)} belonged, ${wanted === ' ' ? 'after' : 'in'} \u201c${word}\u201d.`);
      }
      spans[typed].className = 'ok';
      typed++;
      if (wanted === ' ') {
        complete++;
        extend();
      }
      spans[typed].className = 'next';
      // The letter to type stays in one place and the line moves past it.
      line.style.transform = `translateX(${-spans[typed].offsetLeft}px)`;
    },
    frame: show,
  };
};
