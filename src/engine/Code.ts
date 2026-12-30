export interface Snippet {
  title: string;
  code: string;
}

/** Reads the files in data/programming: each snippet follows a "=== Title" line. */
export function parseSnippets(file: string): Snippet[] {
  return file
    .split(/^=== /m)
    .slice(1)
    .map((part) => {
      const end = part.indexOf('\n');
      return { title: part.slice(0, end).trim(), code: part.slice(end + 1).trimEnd() };
    });
}

/**
 * Words of a piece of code. The first word of every line carries the line
 * breaks and indentation in front of it, so the layout survives the trip
 * through the engine without anyone having to type it.
 */
export function codeWords(code: string): string[] {
  const words: string[] = [];
  let breaks = 1;
  for (const line of code.split('\n')) {
    const text = line.trim();
    if (!text) {
      breaks++;
      continue;
    }
    const indent = line.length - line.trimStart().length;
    const [first, ...rest] = text.split(/\s+/);
    words.push('\n'.repeat(breaks) + ' '.repeat(indent) + first, ...rest);
    breaks = 1;
  }
  return words;
}

/** The symbols a set of snippets leans on, most frequent first. */
export function topSymbols(snippets: Snippet[], count: number): string[] {
  const totals = new Map<string, number>();
  for (const { code } of snippets) {
    for (const symbol of code.match(/[^\p{L}\p{N}\s]/gu) ?? []) totals.set(symbol, (totals.get(symbol) ?? 0) + 1);
  }
  return [...totals].sort((a, b) => b[1] - a[1]).slice(0, count).map(([symbol]) => symbol);
}
