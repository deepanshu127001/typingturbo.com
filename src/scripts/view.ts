import type { Word } from '../engine/TypingEngine';
import { $, root } from './dom';

/** Draws the passage and caret. Only the letters of the word being typed are ever touched. */
export class PassageView {
  private readonly passage = $('#passage');
  private readonly container = $('.words', this.passage);
  private readonly caret = document.createElement('div');
  private elements: HTMLElement[] = [];
  private words: Word[] = [];
  /** The line of code that new words are added to. */
  private line: HTMLElement | undefined;
  private index = 0;
  private offset = 0;
  private idleTimer: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    this.caret.className = 'caret';
    new ResizeObserver(() => this.refresh()).observe(this.passage);
    void document.fonts?.ready.then(() => this.refresh());
  }

  load(words: Word[]): void {
    this.words = words;
    this.index = 0;
    this.offset = 0;
    this.elements = [];
    this.line = undefined;
    this.container.style.transform = '';
    this.container.replaceChildren(this.caret);
    this.append(words);
    this.refresh();
    this.caret.dataset.idle = '';
  }

  /** The words in view fade in one after another. Nothing waits for it, so typing can start at once. */
  arrive(): void {
    if (root.dataset.motion === 'reduced') return;
    this.elements.slice(0, 40).forEach((element, i) =>
      element.animate({ opacity: [0, 1], transform: ['translateY(0.35em)', 'none'] }, { duration: 380, delay: i * 11, easing: 'cubic-bezier(0.2, 0.7, 0.2, 1)', fill: 'backwards' }),
    );
  }

  append(words: Word[]): void {
    const fragment = document.createDocumentFragment();
    for (const word of words) {
      const element = document.createElement('span');
      element.className = 'word';
      element.append(...word.target.map(letter));
      this.elements.push(element);
      if (word.lead) fragment.append((this.line = codeLine(word.lead)));
      (this.line ?? fragment).append(element);
    }
    this.container.append(fragment);
  }

  paint(index: number): void {
    const { target, typed } = this.words[index];
    const element = this.elements[index];
    const count = Math.max(target.length, typed.length);
    while (element.children.length < count) element.append(letter(''));
    while (element.children.length > count) element.lastElementChild!.remove();
    for (let i = 0; i < count; i++) {
      const child = element.children[i];
      const extra = i >= target.length;
      const state = extra ? 'extra' : i >= typed.length ? '' : typed[i] === target[i] ? 'ok' : 'bad';
      if (child.className !== state) child.className = state;
      if (extra && child.textContent !== typed[i]) child.textContent = typed[i];
    }
    if (index === this.index) this.placeCaret();
  }

  move(index: number): void {
    const previous = this.elements[this.index];
    if (index > this.index) {
      const { target, typed } = this.words[this.index];
      previous.classList.toggle('missed', typed.length < target.length);
    }
    this.index = index;
    this.elements[index].classList.remove('missed');
    this.refresh();
  }

  /** Keeps the active word on the middle line of three, or the third line of a taller block of code. */
  refresh(): void {
    const element = this.elements[this.index];
    if (!element) return;
    const lineHeight = parseFloat(getComputedStyle(this.passage).lineHeight);
    const above = this.passage.clientHeight / lineHeight > 4 ? 2 : 1;
    const line = Math.round(element.offsetTop / lineHeight);
    const offset = Math.max(0, line - above) * lineHeight;
    if (offset !== this.offset) {
      this.offset = offset;
      this.container.style.transform = `translateY(${-offset}px)`;
    }
    this.placeCaret();
  }

  private placeCaret(): void {
    const element = this.elements[this.index];
    const position = this.words[this.index].typed.length;
    const next = element.children[position] as HTMLElement | undefined;
    const last = element.lastElementChild as HTMLElement;
    const x = element.offsetLeft + (next ? next.offsetLeft : last.offsetLeft + last.offsetWidth);
    const y = element.offsetTop + (next ?? last).offsetTop;
    this.caret.style.transform = `translate(${x}px, ${y}px)`;
    delete this.caret.dataset.idle;
    clearTimeout(this.idleTimer);
    this.idleTimer = setTimeout(() => (this.caret.dataset.idle = ''), 600);
  }
}

/** A lead is one line break, more for blank lines above, and then the indentation. */
function codeLine(lead: string): HTMLElement {
  const breaks = lead.lastIndexOf('\n') + 1;
  const line = document.createElement('div');
  line.className = 'line';
  line.style.setProperty('--indent', String(lead.length - breaks));
  line.style.setProperty('--blank', String(breaks - 1));
  return line;
}

function letter(character: string): HTMLSpanElement {
  const span = document.createElement('span');
  span.textContent = character;
  return span;
}
