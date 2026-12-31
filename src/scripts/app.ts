import { DEFAULT_CONFIG, formatDuration, pickConfig, readRace, TIME_OPTIONS, WORD_OPTIONS, writeConfig, writeRace, type Language, type Race, type TestConfig } from '../config/modes';
import english from '../data/passages/english.json';
import { analyse, type Analysis, type Targets } from '../engine/Analysis';
import { seeded } from '../engine/Daily';
import { buildDrill, buildParagraph } from '../engine/Exercise';
import { commonSentences, PassageSource } from '../engine/PassageSource';
import { summarise, type Summary } from '../engine/Statistics';
import { Timer } from '../engine/Timer';
import { TypingEngine, wordText } from '../engine/TypingEngine';
import { $, $$, root } from './dom';
import { playKey, settings } from './preferences';
import { addRun } from './history';
import { celebrate, closeMenu, initShell, openPanel, setRunning, tabRestarts } from './shell';
import { readSaved, save } from './storage';
import { currentTheme } from './theme';
import type { CardFormat } from './share';
import type { Track } from './track';
import { PassageView } from './view';

const FIRST_BATCH = 80;
const input = $<HTMLTextAreaElement>('#input');
const passage = $('#passage');
const counter = $('#counter');
const hint = $('#hint');
const test = $('#test');
const results = $('#results');
const touch = matchMedia('(pointer: coarse)').matches;
/** One character is always present in the field, so a backspace on an empty word is still reported. */
const SENTINEL = ' ';

/** Pages with a text of their own, such as Python or the daily challenge, supply it as a track. */
const track: Track | undefined =
  test.dataset.track === 'code' ? (await import('./code-track')).track
  : test.dataset.track === 'daily' ? (await import('./daily-track')).track
  : test.dataset.track === 'lesson' ? (await import('./lesson-track')).track
  : undefined;
const view = new PassageView();
const passages: Partial<Record<Language, string[]>> = { english };
const config: TestConfig = track ? { ...DEFAULT_CONFIG, ...track.config } : pickConfig(new URLSearchParams(location.search), readSaved().test);
let customWords: string[] = [];
let engine: TypingEngine;
let timer: Timer | undefined;
let source: PassageSource;
let opened = false;
let firstLoad = true;
/** Deals out the text on screen, so that a friend can be sent the same one. */
let deal = { seed: 0, opening: false };
/** A friend's challenge, from the link that opened this page. It lasts until another text is asked for. */
let race: Race | undefined;
let invited = track ? undefined : readRace(new URLSearchParams(location.search).get('race'));
let finishedAt = 0;
let loadId = 0;
/** Kept by kind of test, so a sprint is never compared with a long test. */
const lastRuns = new Map<string, Summary>();
const bests = new Map(Object.entries(readSaved().bests));
let shown: { summary: Summary; test: string } | undefined;
let suggested: Exercise[] = [];
/** Set while a suggested exercise is on screen. It is typed to its end, whatever the selected mode. */
let exercise: Exercise | undefined;

interface Exercise {
  kind: 'paragraph' | 'drill';
  words: string[];
  targets: Targets;
  before: Analysis;
}

/** The charts are only fetched once a test is under way. */
const loadReport = () => import('./report');

// ---------------------------------------------------------------- test lifecycle

async function newTest(): Promise<void> {
  const id = ++loadId;
  if (track) {
    setExercise(undefined);
    return setUp(track.take(config));
  }
  const sentences = passages[config.language] ?? (await loadLanguage(config.language));
  if (id !== loadId) return;
  const common = config.text === 'common' ? (await import('../data/words/common.json')).default[config.language] : undefined;
  if (id !== loadId) return;
  race = invited;
  invited = undefined;
  deal = race ?? { seed: Math.floor(Math.random() * 2 ** 32), opening: firstLoad && !common };
  const random = seeded(deal.seed);
  source = new PassageSource(common ? commonSentences(common, random) : sentences, config, deal.opening, random);
  firstLoad = false;
  setExercise(undefined);
  if (race) {
    $('#exercise').hidden = false;
    $('#exercise').textContent = `a friend typed this at ${race.wpm} wpm`;
  } else if (new URLSearchParams(location.search).has('race')) {
    const url = new URL(location.href);
    url.searchParams.delete('race');
    history.replaceState(null, '', url);
  }
  if (config.mode === 'custom') setUp(customWords);
  else if (config.mode === 'words') setUp(source.take(config.words).slice(0, config.words));
  else setUp(source.take(FIRST_BATCH));
}

async function loadLanguage(language: Language): Promise<string[]> {
  const module = language === 'spanish' ? await import('../data/passages/spanish.json') : await import('../data/passages/german.json');
  return (passages[language] = module.default);
}

function setUp(words: string[]): void {
  timer?.stop();
  timer = undefined;
  const timed = config.mode === 'time' && !exercise;
  const durationMs = timed ? config.duration * 1000 : null;
  engine = new TypingEngine(
    words,
    { durationMs, more: timed ? (track ? track.more : () => source.take(FIRST_BATCH)) : undefined, canErase: () => settings.backspace },
    {
      start: (at) => {
        setRunning(true);
        void loadReport().catch(() => undefined);
        timer = new Timer(
          durationMs,
          (elapsed) => {
            if (timed) counter.textContent = clock(config.duration - elapsed);
            showLive(elapsed);
          },
          () => engine.finish(performance.now()),
        );
        timer.start(at);
      },
      word: (index) => view.paint(index),
      move: (index) => {
        view.move(index);
        if (!timed) counter.textContent = String(engine.words.length - index);
        track?.progress?.(index / engine.words.length);
      },
      append: (added) => view.append(added),
      key: (stroke) => {
        playKey(stroke.ok);
        track?.typed?.(stroke);
      },
      finish: showResults,
    },
  );
  setRunning(false);
  $('#live').hidden = true;
  results.hidden = true;
  delete root.dataset.results;
  test.hidden = false;
  counter.textContent = timed ? clock(config.duration) : String(words.length);
  track?.progress?.(0);
  $('#passage-text').textContent = words.slice(0, 40).join(' ').trim();
  view.load(engine.words);
  // The page opens still; every text after that settles in softly.
  if (opened) view.arrive();
  opened = true;
  showNext();
  input.value = SENTINEL;
  if (!touch || document.activeElement === input) focusInput();
  showHint();
}

/** Lessons point at the next key. */
function showNext(): void {
  if (!track?.next) return;
  const word = engine.active;
  track.next(engine.state === 'results' ? undefined : (word.target[word.typed.length] ?? ' '));
}

const repeatTest = (): void => setUp(engine.words.map(wordText));

/** Tracks run for minutes, which read better as 4:59. The home page keeps counting plain seconds. */
const clock = (seconds: number): string => (track ? `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}` : String(seconds));

/** Restart keeps the passage you were on; pressing it on an untouched test deals a new one. */
function restart(): void {
  const kept = engine.state === 'running' || ((exercise || race) && engine.state === 'ready');
  // A restarted snippet stays the same snippet; "next test" moves on to another.
  if (kept || (track?.kind === 'code' && !exercise)) repeatTest();
  else void newTest();
  if (root.dataset.motion !== 'reduced') $('#restart svg').animate({ transform: ['rotate(0)', 'rotate(-360deg)'] }, { duration: 600, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' });
  focusInput();
}

function showResults(summary: Summary): void {
  timer?.stop();
  finishedAt = performance.now();
  setRunning(false);
  const whole = (n: number) => String(Math.round(n));
  const values: Record<string, string> = {
    wpm: whole(summary.wpm),
    raw: whole(summary.raw),
    // Never round an imperfect run up to 100%.
    accuracy: `${summary.accuracy === 100 ? 100 : Math.min(99, Math.round(summary.accuracy))}%`,
    consistency: `${whole(summary.consistency)}%`,
    duration: `${Number((summary.durationMs / 1000).toFixed(1))}s`,
    correct: String(summary.correct),
    incorrect: String(summary.incorrect),
    corrected: String(summary.corrected),
    extra: String(summary.extra),
    missed: String(summary.missed),
    keystrokes: String(summary.keystrokes),
  };
  for (const element of $$('[data-result]', results)) element.textContent = values[element.dataset.result!];
  const analysis = analyse(engine.words, engine.log, summary.durationMs);
  const record = showDeltas(summary);
  test.hidden = true;
  results.hidden = false;
  root.dataset.results = '';
  $('main').scrollTop = 0;
  results.focus({ preventScroll: true });
  countUp($('[data-result=wpm]'), summary.wpm);
  celebrate(record);
  void showReport(summary, analysis);
  // Only a text dealt from a seed can be dealt again for somebody else.
  $('#challenge').hidden = Boolean(track || exercise) || config.mode === 'custom' || summary.wpm < 0.5;
  shown = { summary, test: describeTest() };
  // A test abandoned before the first right key says nothing.
  if (summary.correct) {
    const tenths = (n: number) => Math.round(n * 10) / 10;
    addRun({
      kind: exercise ? 'practice' : (track?.kind ?? 'test'),
      name: describeTest(),
      score: Math.round(summary.wpm),
      raw: Math.round(summary.raw),
      accuracy: tenths(summary.accuracy),
      consistency: tenths(summary.consistency),
      seconds: tenths(summary.durationMs / 1000),
    });
  }
  if (track && !exercise) track.finished?.(summary);
}

function countUp(label: HTMLElement, value: number): void {
  if (root.dataset.motion === 'reduced') return;
  const finished = engine;
  const from = performance.now();
  const step = (now: number): void => {
    if (engine !== finished) return;
    const t = Math.min(1, Math.max(0, now - from) / 700);
    label.textContent = String(Math.round(value * (1 - (1 - t) ** 3)));
    if (t < 1) requestAnimationFrame(step);
  };
  step(from);
}

function showLive(elapsed: number): void {
  const live = $('#live');
  live.hidden = !settings.liveStats || !elapsed;
  if (live.hidden) return;
  const { wpm, accuracy } = summarise(engine.words, engine.index, engine.log, elapsed * 1000);
  live.textContent = `${Math.round(wpm)} wpm   ${accuracy === 100 ? 100 : Math.min(99, Math.round(accuracy))}%`;
}

function describeTest(): string {
  if (exercise) return 'practice';
  if (track) return track.label(config);
  if (config.mode === 'custom') return 'custom text';
  const length = config.mode === 'words' ? `${config.words} words` : config.duration >= 180 && config.duration % 60 === 0 ? `${config.duration / 60} minutes` : `${config.duration} seconds`;
  const extras = [config.text === 'common' && 'common words', config.punctuation && 'punctuation', config.numbers && 'numbers'].filter(Boolean);
  return [length, config.language, ...extras].join(', ');
}

/** The last run is remembered for this visit; best scores are saved in this browser. */
function showDeltas(summary: Summary): boolean {
  const kind = describeTest();
  const earlier = lastRuns.get(kind);
  const record = bests.get(kind) ?? 0;
  const wpm = Math.round(summary.wpm);
  for (const key of ['wpm', 'accuracy'] as const) {
    const change = earlier && Math.round(summary[key]) - Math.round(earlier[key]);
    $(`[data-delta=${key}]`).textContent =
      change === undefined ? '' : change === 0 ? 'same as last run' : `${change > 0 ? '+' : '\u2212'}${Math.abs(change)} on last run`;
  }
  const best = $('#best');
  best.hidden = !record;
  best.textContent = wpm > record ? 'new personal best' : `personal best: ${record}`;
  best.classList.toggle('text-accent', wpm > record);
  const target = Math.max(wpm, record);
  const short = record - wpm;
  $('#goal').textContent = exercise ? 'put it to work' : short > 0 && short <= 10 ? `only ${short} wpm off your best` : target ? `can you beat ${target} wpm?` : 'warm-up done';
  if (track?.kind === 'lesson') {
    // Once a lesson is learnt, the way on becomes the main button and Enter follows it.
    const passed = summary.accuracy >= 95;
    $('.next-steps').toggleAttribute('data-passed', passed);
    $('#next').classList.toggle('step-main', !passed);
    $('#onward').classList.toggle('step-main', passed);
    $('#goal').textContent = passed ? 'one more round' : 'aim for 95% accuracy';
  }
  if (race) {
    const ahead = wpm - race.wpm;
    best.hidden = false;
    best.textContent = ahead > 0 ? `you beat your friend by ${ahead}` : ahead ? `${-ahead} behind your friend` : 'level with your friend';
    best.classList.toggle('text-accent', ahead > 0);
  }
  lastRuns.set(kind, summary);
  if (wpm <= record) return false;
  bests.set(kind, wpm);
  // Custom and practice texts differ every time, so their scores are not worth keeping. The daily challenge keeps its own.
  if (config.mode !== 'custom' && !exercise && track?.kind !== 'daily') save((saved) => (saved.bests[kind] = Math.max(wpm, saved.bests[kind] ?? 0)));
  return record > 0;
}

async function showReport(summary: Summary, analysis: Analysis): Promise<void> {
  const finished = engine;
  // A lesson keeps to the keys taught so far, which an exercise would not.
  const targets = track?.kind === 'lesson' ? null : analysis.targets;
  suggested = [];
  $('#report').hidden = true;
  $('#tables').hidden = true;
  $('#fix-keys').hidden = true;
  if (targets) {
    // Code keeps to real lines of code. English prose can have sentences written to order.
    const bank = config.language === 'english' && track?.kind !== 'code' ? await import('../data/words/bank.json').then((file) => file.default, () => undefined) : undefined;
    if (engine !== finished || results.hidden) return;
    const custom = config.mode === 'custom';
    const sentences = track?.sentences ?? [...(custom ? chunk(customWords, 12) : []), ...(custom && customWords.length >= 60 ? [] : passages[config.language]!)];
    const typed = engine.words.slice(0, engine.index + 1).map((word) => word.target.join('')).join(' ');
    const options = { punctuation: config.punctuation || custom, typed, bank, ...(track && { punctuation: true, split: track.split }) };
    suggested = [
      { kind: 'paragraph', words: buildParagraph(targets, sentences, options), targets, before: analysis },
      { kind: 'drill', words: buildDrill(targets, sentences, options), targets, before: analysis },
    ];
  }
  const practised = exercise;
  const [paragraph, drill] = suggested;
  // The way back in names what this run got wrong, so there is a reason to press it.
  $('#fix-keys').hidden = !targets;
  if (targets) {
    const slow = targets.basis === 'speed';
    const keys = [...targets.keys, ...targets.pairs].map((key) => (key === ' ' ? 'space' : key)).slice(0, 4);
    $('#fix-title').textContent = slow ? 'Speed up slow keys' : keys.length ? 'Fix your weak keys' : 'Fix tricky words';
    $('#fix-note').textContent = keys.length ? keys.join('  ') : targets.words.slice(0, 2).join('  ');
  }
  // Without the charts the numbers above still stand on their own.
  const report = await loadReport().catch(() => undefined);
  if (!report || engine !== finished || results.hidden) return;
  report.renderReport({
    analysis: { ...analysis, targets },
    exercises: targets && { paragraph: paragraph.words, drill: drill.words },
    practised,
    language: config.language,
    raw: summary.raw,
  });
}

function chunk(words: string[], size: number): string[] {
  const chunks: string[] = [];
  for (let i = 0; i < words.length; i += size) chunks.push(words.slice(i, i + size).join(' '));
  return chunks;
}

function setExercise(next: Exercise | undefined): void {
  exercise = next;
  const label = $('#exercise');
  label.hidden = !next;
  if (next) {
    const { keys, pairs, words } = next.targets;
    const focus = [...keys, ...pairs];
    label.textContent = `practising ${(focus.length ? focus : words).join('  ')}`;
  }
  showConfig();
}

function startExercise(kind: Exercise['kind']): void {
  const next = suggested.find((e) => e.kind === kind);
  if (!next) return;
  loadId++; // a passage still loading must not replace the exercise
  setExercise(next);
  setUp(next.words);
  focusInput();
}

// ---------------------------------------------------------------- input

function readInput(): void {
  const now = performance.now();
  const value = input.value;
  if (!value.startsWith(SENTINEL)) {
    // The sentinel itself was deleted: a backspace at the start of the word.
    const typed = engine.active.typed.length;
    if (typed) engine.input('', now);
    else engine.back(now, lastInputType === 'deleteWordBackward');
    showNext();
    syncInput();
    return;
  }
  const text = value.slice(SENTINEL.length);
  engine.input(text, now);
  showNext();
  // With backspace off the engine keeps what was typed, so the field has to be put back.
  if (/\s/.test(text) || (!settings.backspace && text !== engine.active.typed.join(''))) syncInput();
}

/**
 * Enter ends a line of code. It also counts as the space after a finished word, because a long
 * line may wrap on a narrow screen and then looks like two. Anywhere else it does nothing.
 */
function takesEnter(): boolean {
  if (!engine.words[0].lead || !engine.active?.typed.length) return false;
  const next = engine.words[engine.index + 1];
  return !next || Boolean(next.lead) || engine.active.typed.length >= engine.active.target.length;
}

function syncInput(): void {
  input.value = SENTINEL + engine.active.typed.join('');
}

let lastInputType = '';
input.addEventListener('beforeinput', (event) => {
  lastInputType = event.inputType;
  if (/^insert(LineBreak|Paragraph)/.test(event.inputType) && track && !takesEnter()) event.preventDefault();
  if (!settings.backspace && event.inputType.startsWith('delete')) event.preventDefault();
  if (/^insertFrom(Paste|Drop|Yank)|^insertReplacementText|^history/.test(event.inputType)) event.preventDefault();
});
input.addEventListener('input', (event) => {
  // Dead keys and IMEs pass through half-formed characters. Android composes every
  // word, so waiting there would hide all feedback until the space bar.
  if ((event as InputEvent).isComposing && !touch) return;
  readInput();
});
input.addEventListener('compositionend', () => readInput());
input.addEventListener('keydown', (event) => {
  // The caret must stay at the end of the hidden field.
  if (/^(Arrow|Home|End|Page)/.test(event.key) || (event.key.toLowerCase() === 'a' && (event.metaKey || event.ctrlKey))) event.preventDefault();
  if (event.key === 'Enter' && !event.isComposing && !(track && takesEnter())) event.preventDefault();
});
input.addEventListener('focus', () => {
  input.setSelectionRange(input.value.length, input.value.length);
  showHint();
});
input.addEventListener('blur', showHint);

function focusInput(): void {
  input.focus({ preventScroll: true });
}

function showHint(): void {
  const focused = document.activeElement === input;
  passage.toggleAttribute('data-blurred', !focused);
  hint.hidden = focused;
  hint.textContent = touch ? 'tap the text to type' : 'press any key to continue';
}

for (const type of ['keydown', 'keyup'] as const) {
  document.addEventListener(type, (event) => {
    // Autofill can send key events that carry no modifier state.
    if (event.getModifierState) $('#caps').hidden = !event.getModifierState('CapsLock');
  });
}

passage.addEventListener('pointerdown', (event) => {
  event.preventDefault();
  focusInput();
});

document.addEventListener('keydown', (event) => {
  if (document.querySelector('dialog[open]')) return;
  if (event.key === 'Escape') {
    if (!closeMenu()) restart();
    return;
  }
  if (event.metaKey || event.ctrlKey || event.altKey) return;
  const target = event.target as HTMLElement;
  // Tab restarts from the passage and the results. Shift+Tab, and Tab on any control, still move focus.
  if (tabRestarts(event, input, results)) {
    event.preventDefault();
    if (!event.repeat) restart();
    return;
  }
  if (!results.hidden) {
    // Ignore the tail of the typing burst that ended the test.
    const settled = performance.now() - finishedAt > 500;
    if (event.key === 'Enter' && target === results && settled) {
      const onward = document.querySelector<HTMLElement>('.next-steps[data-passed] #onward');
      if (onward) onward.click();
      else void newTest();
    }
    if (event.key === ' ' && !settled) event.preventDefault();
    return;
  }
  // Typing works from anywhere, except that Space and Enter still press a focused control.
  if (target !== input && target.tagName !== 'SELECT' && event.key.length === 1 && (event.key !== ' ' || target === document.body)) focusInput();
});

// ---------------------------------------------------------------- options

function changeConfig(change: Partial<TestConfig>): void {
  Object.assign(config, change);
  setExercise(undefined);
  if (track) return void newTest();
  const url = new URL(location.href);
  writeConfig(config, url.searchParams);
  history.replaceState(null, '', url);
  if (config.mode !== 'custom') {
    const query = new URLSearchParams();
    writeConfig(config, query);
    save((saved) => (saved.test = query.toString()));
  }
  void newTest();
}

function showConfig(): void {
  const press = (selector: string, active: (element: HTMLElement) => boolean) =>
    $$(selector).forEach((element) => element.setAttribute('aria-pressed', String(active(element))));
  press('[data-mode]', (e) => !exercise && e.dataset.mode === config.mode);
  press('[data-duration]', (e) => !exercise && config.mode === 'time' && Number(e.dataset.duration) === config.duration);
  if (track) return;
  press('button[data-words]', (e) => !exercise && Number(e.dataset.words) === config.words);
  press('[data-flag]', (e) => config[e.dataset.flag as 'punctuation' | 'numbers']);
  for (const group of $$('[data-group]')) group.hidden = group.dataset.group !== config.mode;
  for (const element of $$('[data-text-options]')) element.hidden = config.mode === 'custom';
  $<HTMLSelectElement>('#language').value = config.language + (config.text === 'common' ? ':common' : '');
  passage.lang = { english: 'en', spanish: 'es', german: 'de' }[config.language];

  const length = $('[data-length]');
  const label = $('[data-length-label]');
  const special = config.mode === 'time' ? !TIME_OPTIONS.includes(config.duration) : !WORD_OPTIONS.includes(config.words);
  length.hidden = config.mode === 'custom';
  length.setAttribute('aria-pressed', String(special && !exercise));
  label.hidden = !special;
  label.textContent = config.mode === 'time' ? formatDuration(config.duration) : String(config.words);
  $('svg', length).toggleAttribute('hidden', special);
}

for (const button of $$('[data-mode]')) {
  button.addEventListener('click', () =>
    button.dataset.mode === 'custom' ? void openPanel('custom') : changeConfig({ mode: button.dataset.mode as 'time' | 'words' }),
  );
}
for (const button of $$('[data-duration]')) button.addEventListener('click', () => changeConfig({ mode: 'time', duration: Number(button.dataset.duration) }));
for (const button of $$('button[data-words]')) button.addEventListener('click', () => changeConfig({ words: Number(button.dataset.words) }));
for (const button of $$('[data-flag]')) {
  const flag = button.dataset.flag as 'punctuation' | 'numbers';
  button.addEventListener('click', () => changeConfig({ [flag]: !config[flag] }));
}
document.querySelector('#language')?.addEventListener('change', (event) => {
  const [language, text] = (event.target as HTMLSelectElement).value.split(':');
  changeConfig({ language: language as Language, text: text === 'common' ? 'common' : 'sentences' });
});

// ---------------------------------------------------------------- panels and header

initShell({
  beforeOpen() {
    if (engine.state === 'running') repeatTest();
  },
  async open(panel) {
    const panels = await import('./custom-panel');
    if (panel === 'length') panels.openLength(config, changeConfig);
    else
      panels.openCustom((words) => {
        customWords = words;
        changeConfig({ mode: 'custom' });
      });
  },
  refocus(closedPanel) {
    if (results.hidden) {
      if (!touch) focusInput();
    } else if (!closedPanel) results.focus({ preventScroll: true });
  },
  busy: () => engine.state === 'running',
});

for (const button of $$('[data-exercise] button')) {
  button.addEventListener('click', () => startExercise(button.closest<HTMLElement>('[data-exercise]')!.dataset.exercise as Exercise['kind']));
}
// Following a link to this same page would reload it, and a reload always ends full screen.
for (const link of track ? [] : $$<HTMLAnchorElement>('header a[href="/"]')) {
  link.addEventListener('click', (event) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    closeMenu();
    void newTest().then(focusInput);
  });
}
$('#restart').addEventListener('click', restart);
track?.connect?.(() => void newTest().then(focusInput));
document.querySelector('#next')?.addEventListener('click', () => void newTest().then(focusInput));
$('#fix-keys').addEventListener('click', () => startExercise('paragraph'));
document.querySelector('#again')?.addEventListener('click', () => {
  repeatTest();
  focusInput();
});

/** Shows the outcome on the button itself for a moment. */
function report(button: HTMLElement, label: string, outcome: string): void {
  const text = $('span', button);
  text.textContent = outcome;
  setTimeout(() => (text.textContent = label), 1600);
}
$('#challenge').addEventListener('click', async () => {
  if (!shown) return;
  const wpm = Math.min(999, Math.max(1, Math.round(shown.summary.wpm)));
  const url = new URL('/', location.origin);
  writeConfig(config, url.searchParams);
  url.searchParams.set('race', writeRace({ ...deal, wpm }));
  const text = `I typed ${wpm} wpm. Can you beat me on the same text?`;
  // Phones have a share sheet; elsewhere a link to paste is quicker.
  if (touch && navigator.share) return void navigator.share({ text, url: url.href }).catch(() => undefined);
  const copied = await navigator.clipboard.writeText(`${text} ${url.href}`).then(() => true, () => false);
  report($('#challenge'), 'challenge a friend', copied ? 'link copied' : 'copy failed');
});
$('#copy-result').addEventListener('click', async () => {
  if (!shown) return;
  const result = shown;
  const copied = await import('./share').then(({ resultText }) => navigator.clipboard.writeText(resultText(result))).then(() => true, () => false);
  report($('#copy-result'), 'copy result', copied ? 'copied' : 'copy failed');
});
$('#save-card').addEventListener('click', async () => {
  if (!shown) return;
  const result = shown;
  const format = $<HTMLSelectElement>('#card-format').value as CardFormat;
  const saved = await import('./share')
    .then(({ renderCard }) => renderCard(result, currentTheme(), format))
    .then((blob) => {
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = `typingturbo-${Math.round(result.summary.wpm)}wpm-${format}.png`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
      return true;
    })
    .catch(() => false);
  report($('#save-card'), 'save image', saved ? 'saved' : 'save failed');
});

showConfig();
void newTest();
// Other pages link here to open the custom passage panel.
if (!track && location.hash === '#custom') {
  history.replaceState(null, '', location.pathname + location.search);
  void openPanel('custom');
}
