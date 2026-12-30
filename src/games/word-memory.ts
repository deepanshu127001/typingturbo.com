import { element, pickWord, shake, type StartGame } from './game';

export const start: StartGame = ({ field, words, hud, sound, over, fx }) => {
  const bar = element('i', '', element('div', 'bank', field));
  const line = element('p', 'memory', field);
  const prompt = element('p', 'queue', field);
  let round = 0;
  let recalled = 0;
  let lives = 3;
  let text = '';
  let spans: HTMLElement[] = [];
  let typed = 0;
  let reading = 0;
  let readFor = 1;
  const show = () => hud([['round', String(round)], ['words', String(recalled)], ['lives', String(lives)]]);

  function deal(): void {
    round++;
    const chosen: string[] = [];
    while (chosen.length < round + 2) chosen.push(pickWord(words, (word) => word.length >= 3 && word.length <= 7, chosen));
    text = chosen.join(' ');
    typed = 0;
    reading = readFor = 1 + chosen.length * 0.7;
    line.replaceChildren();
    spans = [];
    chosen.forEach((word, i) => {
      if (i) spans.push(element('span', '', line, ' '));
      const group = element('span', 'group', line);
      for (const letter of word) spans.push(element('span', 'ok', group, letter));
    });
    prompt.textContent = 'remember these';
    show();
  }
  function hide(): void {
    spans.forEach((span, i) => {
      if (text[i] === ' ') return;
      span.className = i ? '' : 'next';
      span.textContent = '\u00b7';
      span.classList.add('turn');
      span.style.animationDelay = `${i * 18}ms`;
    });
    prompt.textContent = 'now type them';
  }
  deal();

  return {
    press(character) {
      if (reading > 0) return;
      // Spaces are welcome between words but never needed.
      if (text[typed] === ' ') {
        typed++;
        if (character === ' ') {
          spans[typed].className = 'next';
          return;
        }
      }
      if (character === ' ') return;
      const ok = character === text[typed];
      sound(ok);
      const span = spans[typed];
      span.textContent = text[typed];
      if (!ok) {
        // The letter is given away, so the same one never costs two lives.
        const given = span.classList.contains('given');
        span.className = 'given next';
        shake(span);
        if (given) return;
        lives--;
        fx.burst(fx.at(span), 14, 'error');
        fx.jolt(8);
        show();
        const from = text.lastIndexOf(' ', typed) + 1;
        const end = text.indexOf(' ', from);
        if (!lives) over(recalled, `You reached round ${round}. The word was \u201c${text.slice(from, end < 0 ? undefined : end)}\u201d.`);
        return;
      }
      span.className = 'ok';
      typed++;
      if (typed < text.length && text[typed] !== ' ') spans[typed].className = 'next';
      if (typed === text.length || text[typed] === ' ') {
        recalled++;
        const spot = fx.at(span.parentElement!);
        fx.burst(spot, 18);
        fx.ring(spot, 12, 60);
        show();
      }
      if (typed === text.length) {
        fx.label({ x: field.clientWidth / 2, y: field.clientHeight / 2 }, `round ${round} clear`, 'accent', 32);
        deal();
      }
    },
    frame(seconds) {
      if (reading <= 0) return;
      reading -= seconds;
      bar.style.transform = `scaleX(${Math.max(0, reading) / readFor})`;
      if (reading <= 0) hide();
    },
  };
};
