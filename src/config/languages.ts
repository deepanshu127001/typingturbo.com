import { parseSnippets, type Snippet } from '../engine/Code';

export interface CodeLanguage {
  /** Matches the file name in data/programming and the start of the page address. */
  id: string;
  name: string;
  /** A few words for lists. */
  tagline: string;
  intro: string;
  /** What is particular about typing this language. */
  tips: string[];
}

export const CODE_LANGUAGES: CodeLanguage[] = [
  {
    id: 'python', name: 'Python', tagline: 'colons, underscores and f-strings',
    intro: 'Python has few brackets to type but plenty of underscores, colons and quotes. These snippets cover classes, decorators, comprehensions and formatted strings.',
    tips: ['Names like __init__ need Shift held through two underscores. Hold it once, not twice.', 'Every def, if, for and with ends in a colon. Practise the colon and Enter as one movement.', 'f-strings nest quotes, braces and format codes such as {word:<12}, which is where most Python typing slows down.'],
  },
  {
    id: 'javascript', name: 'JavaScript', tagline: 'arrows, braces and template strings',
    intro: 'Modern JavaScript is dense with arrows, destructuring and template literals. These snippets use the async, array and class syntax found in everyday front-end and Node code.',
    tips: ['The arrow => mixes an unshifted and a shifted key. Type = first, then add Shift for >.', 'Template strings need a backtick, a dollar sign and a brace: `${value}`. Learn that opening as one chord.', 'Chained calls start lines with a dot, so your ring finger opens a surprising number of lines.'],
  },
  {
    id: 'typescript', name: 'TypeScript', tagline: 'generics, unions and annotations',
    intro: 'TypeScript adds types on top of JavaScript, and with them many more colons, angle brackets and pipes. These snippets practise generics, unions, interfaces and typed functions.',
    tips: ['Generics such as Map<string, T> put Shift on both brackets while the letters between stay lower case.', 'The union pipe | sits at the far edge of most keyboards. Reach with the little finger and come straight back.', 'Annotations follow one rhythm: name, colon, space, type.'],
  },
  {
    id: 'java', name: 'Java', tagline: 'long names and capital letters',
    intro: 'Java rewards steady hands: long camelCase names, frequent capitals and a semicolon on nearly every line. These snippets include records, streams, generics and file handling.',
    tips: ['Capitals in the middle of names, as in IllegalStateException, reward using the Shift key opposite the letter.', 'Lines often end in ); or }; so practise those pairs together.', 'Keywords such as public, private, static and final return constantly. Type them as whole words.'],
  },
  {
    id: 'c', name: 'C', tagline: 'pointers, asterisks and arrows',
    intro: 'C is short on words and heavy on symbols. These snippets work through pointers, structs, memory allocation and loops, where a misplaced asterisk changes the meaning.',
    tips: ['The member arrow -> joins an unshifted hyphen with a shifted >. It is slower than it looks.', 'Asterisks and ampersands both need Shift and a stretch to the number row.', 'Format strings such as "%d\\n" pack a percent sign and a backslash into a few keys.'],
  },
  {
    id: 'cpp', name: 'C++', tagline: 'double colons, templates and streams',
    intro: 'C++ asks for every symbol C does, then adds scopes, templates and streams. These snippets use maps, smart pointers, templates and lambdas from modern C++.',
    tips: ['std:: appears everywhere. Hold Shift through both colons.', 'Stream operators << and >> are quick repeats on one key while Shift stays down.', 'A lambda opens with [](, three different brackets in a row.'],
  },
  {
    id: 'csharp', name: 'C#', tagline: 'properties, LINQ and braces',
    intro: 'C# mixes PascalCase names with braces on lines of their own. These snippets cover LINQ, properties, async methods and pattern matching with records.',
    tips: ['Methods and properties start with a capital, so Shift is busy at the start of nearly every name.', 'Accessors such as { get; init; } are a fixed phrase that is worth making automatic.', 'With braces on separate lines you press Enter often. Return to the home row after each one.'],
  },
  {
    id: 'go', name: 'Go', tagline: 'short names and := assignments',
    intro: 'Go keeps names short and has no semicolons to type, but := and error checks come round again and again. These snippets include a web handler, goroutines, methods and wrapped errors.',
    tips: ['The := operator is a shifted key followed by an unshifted one. Release Shift early or you will type :+.', 'if err != nil { is the most common line in Go. Type it until it needs no thought.', 'Channel arrows <- begin with Shift and end without it.'],
  },
  {
    id: 'rust', name: 'Rust', tagline: 'ampersands, macros and matches',
    intro: 'Rust uses almost every symbol on the keyboard. These snippets practise enums and match, borrowing, traits, macros and the ? operator.',
    tips: ['Macros such as println! place an exclamation mark directly before a bracket.', 'Match arms end in => and a comma. Keep an even pace across the whole arm.', 'Paths, generics and references combine in things like &mut Vec<T>, so slow down slightly before the symbols.'],
  },
  {
    id: 'php', name: 'PHP', tagline: 'dollar signs and object arrows',
    intro: 'Every PHP variable starts with a dollar sign and every method call uses an arrow. These snippets cover prepared statements, classes, form validation and templates.',
    tips: ['$ comes before every variable, so make the Shift and 4 reach a reflex.', '$this-> is three symbols and a word in one breath.', 'Arrays use => while objects use ->. Watch which one is coming.'],
  },
  {
    id: 'ruby', name: 'Ruby', tagline: 'blocks, symbols and pipes',
    intro: 'Ruby reads close to English, with symbols, blocks and pipes between the words. These snippets use Enumerable, hashes, regular expressions and case expressions.',
    tips: ['Block arguments sit between two pipes: { |name| ... }. Both pipes need Shift.', 'Interpolation is #{value}, with a hash where JavaScript has a dollar sign.', 'Instance variables begin with @, a stretch for the left ring finger on a US keyboard.'],
  },
  {
    id: 'swift', name: 'Swift', tagline: 'optionals, closures and labels',
    intro: 'Swift relies on argument labels, optionals and trailing closures. These snippets practise structs, guard statements, enums and collection methods.',
    tips: ['String interpolation is \\(value), which starts with a backslash and a bracket.', 'Closures use $0 and $1, so the dollar sign is followed at once by an unshifted digit.', 'Labels such as in: and separator: put a colon and a space inside almost every call.'],
  },
  {
    id: 'kotlin', name: 'Kotlin', tagline: 'null safety and lambdas',
    intro: 'Kotlin trims the words from Java and adds null-safe operators. These snippets cover data classes, sealed interfaces, extension functions and safe calls.',
    tips: ['The safe call ?. and the Elvis operator ?: start with the same key, then part ways.', 'Lambdas follow a call directly, as in filter { it.done }. Keep the spaces inside the braces.', 'String templates are "$name" or "${user.name}". The braces only appear when there is a dot.'],
  },
  {
    id: 'dart', name: 'Dart', tagline: 'named parameters and async code',
    intro: 'Dart, the language of Flutter, leans on named parameters and nested constructors. These snippets practise classes, futures, streams and mixins.',
    tips: ['Nested calls close with runs like ), ) and });. Count them by rhythm.', 'Named arguments repeat a pattern: name, colon, space, value, comma.', 'Strings use single quotes, which saves the Shift key you would need for double ones.'],
  },
  {
    id: 'r', name: 'R', tagline: 'arrows, tildes and data frames',
    intro: 'R has an assignment arrow and formula syntax found in few other languages. These snippets cover data frames, functions, a linear model and the native pipe.',
    tips: ['Assignment is <- with a space on each side. Shift applies only to the first character.', 'Formulas use the tilde ~, in the top left corner of a US keyboard.', 'Indexing such as x[order(-y), ] ends with a comma, a space and a bracket that are easy to drop.'],
  },
  {
    id: 'sql', name: 'SQL', tagline: 'capital keywords and commas',
    intro: 'SQL is mostly words, many of them in capitals. These snippets practise joins, grouping, table definitions, window functions and updates.',
    tips: ['For capital keywords, hold the Shift key on the side opposite the letter, or switch hands as the word goes on.', 'Aliases such as c.name put a dot in the middle of words. Do not add a space after it.', 'Comparisons like >= and quoted dates bring in the number row, so keep your wrists loose.'],
  },
  {
    id: 'html', name: 'HTML', tagline: 'angle brackets and attributes',
    intro: 'HTML is a rhythm of angle brackets, equals signs and quotes. These snippets cover a page skeleton, a form, an article and a table.',
    tips: ['A closing tag begins with </, one shifted key and one plain one.', 'Attributes follow a fixed shape: name="value". Practise the =" pair as one unit.', 'Editors often close tags for you. Here you type them all, which is good practice for the brackets.'],
  },
  {
    id: 'css', name: 'CSS', tagline: 'hyphens, colons and units',
    intro: 'CSS repeats one shape, property then value, thousands of times over. These snippets practise grids, custom properties, focus states and keyframes.',
    tips: ['Every declaration is a colon, a space, a value and a semicolon.', 'Hyphens fill property names. Reach for them with the little finger and keep the rest of the hand still.', 'Values mix digits and letters, as in 1.5rem and 150ms, so the switch between rows matters more than raw speed.'],
  },
  {
    id: 'bash', name: 'Bash and Linux commands', tagline: 'flags, pipes and quotes',
    intro: 'The command line punishes small slips. These snippets practise everyday Linux commands and short scripts full of flags, pipes, quotes and expansions.',
    tips: ['Flags are a hyphen and a letter with no space between, but there is always a space before.', '"$(command)" stacks a quote, a dollar sign and a bracket. Type it slowly at first.', 'Paths alternate slashes and short words. Let the little finger find the slash without looking.'],
  },
  {
    id: 'git', name: 'Git commands', tagline: 'branches, commits and flags',
    intro: 'Git commands are short, and you type them all day. This set runs from starting a branch to rebasing, undoing mistakes and tagging a release.',
    tips: ['Long flags begin with two hyphens. Tap the key twice in rhythm.', 'Branch names such as feature/checkout-form mix slashes and hyphens with words.', 'References like HEAD~2 combine capitals, a tilde and a digit.'],
  },
];

const files = import.meta.glob<string>('../data/programming/*.txt', { eager: true, query: '?raw', import: 'default' });

export const snippetsFor = (id: string): Snippet[] => parseSnippets(files[`../data/programming/${id}.txt`] ?? '');

export const languagePath = (id: string): string => `/${id}-typing-test`;
