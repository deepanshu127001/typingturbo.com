/** A short course: each lesson adds a few keys to those already learnt. */
export interface Lesson {
  id: string;
  name: string;
  /** Keys this lesson adds, unshifted. */
  keys: string;
  /** What is typed: letters only, capitals, numbers or symbols. */
  kind: 'letters' | 'capitals' | 'numbers' | 'symbols';
  tagline: string;
  intro: string;
  tips: string[];
}

export const LESSONS: Lesson[] = [
  {
    id: 'home-row', name: 'Home row', keys: 'asdfjkl;', kind: 'letters', tagline: 'a s d f and j k l ;',
    intro: 'Rest your left fingers on A S D F and your right fingers on J K L and the semicolon. The small bumps on F and J let you find this place without looking. Every other key is reached from here.',
    tips: ['Let each finger press only its own key, even when another finger feels quicker.', 'Use a thumb for the space bar.', 'Look at the screen, not at your hands. The keyboard on this page shows the next key.'],
  },
  {
    id: 'g-and-h', name: 'G and H', keys: 'gh', kind: 'letters', tagline: 'the middle of the home row',
    intro: 'G and H sit between your index fingers. The left index finger moves right to G, the right one moves left to H, and both go straight back to their bumps.',
    tips: ['Move only the finger, not the whole hand.', 'Feel for the bump on F or J each time you return.'],
  },
  {
    id: 'e-and-i', name: 'E and I', keys: 'ei', kind: 'letters', tagline: 'two vowels, middle fingers',
    intro: 'E is the most used letter in English. Both keys are one row up, a little to the left of where your middle fingers rest.',
    tips: ['Stretch the middle finger up and let it drop back.', 'Keep your wrists level; bending them up slows the reach.'],
  },
  {
    id: 'r-u-t-y', name: 'R, U, T and Y', keys: 'rtuy', kind: 'letters', tagline: 'index fingers on the top row',
    intro: 'The left index finger takes R and T, the right one takes U and Y. T and Y are the longest reaches on this row, so they deserve the most attention.',
    tips: ['Y belongs to the right hand on a standard QWERTY keyboard.', 'Go slowly enough to get every key right. Speed follows accuracy.'],
  },
  {
    id: 'w-o-q-p', name: 'W, O, Q and P', keys: 'woqp', kind: 'letters', tagline: 'the edges of the top row',
    intro: 'Ring fingers reach W and O, little fingers reach Q and P. These fingers are weaker, so an even rhythm matters more here than speed.',
    tips: ['Keep the other fingers resting on the home row while a little finger reaches.', 'Press lightly. A key needs less force than you expect.'],
  },
  {
    id: 'v-b-n-m', name: 'V, B, N and M', keys: 'vbnm', kind: 'letters', tagline: 'index fingers on the bottom row',
    intro: 'The left index finger curls down to V and B, the right one to N and M. B is the furthest of the four.',
    tips: ['Curl the finger towards your palm and keep the hand still.', 'Press B with the left hand, even if the right feels closer.'],
  },
  {
    id: 'c-x-z', name: 'C, X, Z, comma and full stop', keys: 'cxz,.', kind: 'letters', tagline: 'the rest of the bottom row',
    intro: 'C, X and Z belong to the left middle, ring and little fingers. On the right, the middle finger types the comma and the ring finger the full stop. With these you have the whole alphabet.',
    tips: ['Each key is down and slightly to the right of its finger on the left hand.', 'Type the space after a comma without a pause, as one movement.'],
  },
  {
    id: 'capital-letters', name: 'Capital letters', keys: '', kind: 'capitals', tagline: 'using both Shift keys',
    intro: 'Hold Shift with the little finger of the hand that is not typing the letter. For a capital A, the right little finger holds Shift; for a capital L, the left one does.',
    tips: ['Leave Caps Lock alone for single capitals.', 'Press Shift just before the letter and let go just after it.'],
  },
  {
    id: 'numbers', name: 'Numbers', keys: '1234567890', kind: 'numbers', tagline: 'the number row',
    intro: 'Each finger goes two rows up to its number. Index fingers take two each on both sides: 4 and 5 on the left, 6 and 7 on the right.',
    tips: ['Read the whole number before you start typing it.', 'Come back to the home row after each number.'],
  },
  {
    id: 'punctuation-and-symbols', name: 'Punctuation and symbols', keys: "-'/", kind: 'symbols', tagline: 'quotes, brackets and more',
    intro: 'Most symbols are a familiar key with Shift held. The right little finger does the most work here, with quotes, colons, question marks and hyphens all close to it. Positions are those of a US keyboard.',
    tips: ['Hold Shift with the hand that is not typing the symbol.', 'Practise brackets as a pair: 9 and 0 with Shift.'],
  },
];

export const lessonPath = (id: string): string => `/typing-lessons/${id}`;
/** The name a lesson's best score is saved under. */
export const lessonLabel = ({ name }: Lesson): string => `lesson: ${name}`;
