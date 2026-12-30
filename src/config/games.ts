export interface GameInfo {
  id: string;
  name: string;
  tagline: string;
  description: string;
  /** What the best score counts. */
  unit: string;
  intro: string;
  rules: string[];
  trains: string;
}

export const GAMES: GameInfo[] = [
  {
    id: 'bubble-pop', name: 'Bubble pop', tagline: 'pop one, start a chain reaction',
    description: 'Type the words inside rising bubbles to pop them and set off chain reactions. A free bubble typing game with combos and special bubbles.',
    unit: 'points',
    intro: 'Bubbles float up with words inside. Type a word to pop its bubble, and every bubble it touches goes too.',
    rules: ['The first letter you type aims at the highest bubble that starts with it. You can also click a bubble to aim at it.', 'A pop spreads to touching bubbles, and each one in the chain is worth more than the last.', 'Dashed bubbles slow everything down for five seconds. Double-ringed ones blast everything around them.', 'Five words without a wrong key raise the combo, up to five times the points.', 'Three bubbles at the top end the game.'],
    trains: 'Choosing well at speed. The best word is often not the nearest one, so you learn to look around while you type.',
  },
  {
    id: 'bubble-blow', name: 'Bubble blow', tagline: 'wait for the points, not too long',
    description: 'Letter bubbles swell until they burst. Hit the key late for more points, but not too late. A free letter bubble typing game.',
    unit: 'points',
    intro: 'Each bubble holds one letter and keeps growing. Press its key before it bursts. The bigger it is, the more it pays.',
    rules: ['A small bubble pays one point, a full one ten.', 'A bubble that shakes is about to burst. Popping it then counts as just in time.', 'Five hits in a row raise the combo. A wrong key resets it.', 'Five burst bubbles end the game.'],
    trains: 'Single keys on demand. You keep several letters in view and choose when to strike, which builds calm as well as reach.',
  },
  {
    id: 'falling-words', name: 'Falling words', tagline: 'clear the sky before anything lands',
    description: 'Type falling words before they reach the ground. Three lives, rising speed, no account. A free typing game that runs in your browser.',
    unit: 'points',
    intro: 'Words drift down the screen. Type one to clear it before it lands.',
    rules: ['The first letter you type picks the lowest word that starts with it. Finish that word before starting another.', 'Backspace lets go of a word so you can switch to a more urgent one.', 'Each letter of a cleared word scores one point, multiplied by the level and your combo. The level rises every eight words, the combo every five without a wrong key.', 'Three words on the ground end the game.'],
    trains: 'Reading ahead. You have to choose the next word while your fingers finish the current one, which is what keeps fast typists from pausing between words.',
  },
  {
    id: 'type-race', name: 'Type race', tagline: 'three rivals and your own best',
    description: 'Race three pace runners and your own best speed by typing a passage. The clock starts on your first key. Free online typing race.',
    unit: 'wpm',
    intro: 'Type the passage to move along the track. Three pace runners and your own best set off with your first key.',
    rules: ['The rivals hold a steady 30, 50 and 80 words per minute.', 'After your first finish, a fourth runner repeats your best speed.', 'A wrong key does not move you. Type the right one to carry on.', 'You can finish after the rivals. Your speed counts whatever your place.'],
    trains: 'An even pace. Rivals that never speed up show exactly where in a sentence you slow down.',
  },
  {
    id: 'time-bank', name: 'Time bank', tagline: 'every word buys a little more time',
    description: 'Start with 15 seconds and earn more with every word you type. How long can you last? A free survival typing game.',
    unit: 'words',
    intro: 'You have 15 seconds. Every finished word pays time back in, but a little less than the one before.',
    rules: ['The clock starts with your first key.', 'Longer words pay more time.', 'Each wrong key costs half a second.', 'The bank never holds more than 20 seconds, and the game ends when it is empty.'],
    trains: 'Accuracy under pressure. Mistakes cost time directly, so rushing loses to clean typing.',
  },
  {
    id: 'key-reflex', name: 'Key reflex', tagline: 'hit the lit key, eyes up',
    description: 'A key lights up, you press it. Measure your reaction time across the whole keyboard in 45 seconds. Free keyboard reflex game.',
    unit: 'keys',
    intro: 'A key lights up on the screen. Press it as fast as you can, then the next, for 45 seconds.',
    rules: ['Only the lit key counts. A wrong key is recorded as a miss.', 'The first 15 seconds use the home row, the next 15 add the top row, and the last 15 use all three.', 'At the end you see your average reaction time and your slowest key.'],
    trains: 'Finding keys without looking down. The picture shows where the key is, so your eyes can stay on the screen.',
  },
  {
    id: 'one-mistake', name: 'One mistake', tagline: 'a single wrong key ends it',
    description: 'Type as many words as you can in a row. One wrong key and the run is over. A free sudden death typing game for accuracy.',
    unit: 'words',
    intro: 'An endless line of words and no second chances. The first wrong key ends the run.',
    rules: ['There is no time limit, so go as slowly as you like.', 'Spaces count: a missed space is a mistake.', 'Your score is the number of complete words.'],
    trains: 'Clean keystrokes. When speed earns nothing, you notice which letters you usually rely on backspace to fix.',
  },
  {
    id: 'word-memory', name: 'Word memory', tagline: 'read it, lose it, type it',
    description: 'Memorise a row of words, then type them once they vanish. Each round adds a word. A free memory and typing game.',
    unit: 'words',
    intro: 'A few words appear, then vanish. Type them back from memory, in order.',
    rules: ['Round one has three words. Each round adds another.', 'Dots show how long each word was.', 'A wrong key costs one of three lives and shows you the letter.', 'Your score is every word you have recalled.'],
    trains: 'Holding a phrase in your head while you type it, the skill behind copying text without looking back at every word.',
  },
];

export const gamePath = (id: string): string => `/typing-games/${id}`;

/** The name a game's best score is saved under. */
export const gameKey = (id: string): string => `game: ${id}`;
