/**
 * A failure the caller can fix: an unknown name, a filter without the section it filters. Tools
 * turn it into an `isError` result whose message names the next call to make.
 */
export class ToolInputError extends Error {}

/**
 * The longest name, topic, part, state or query a tool accepts. It bounds the edit-distance work
 * `closest()` does against every candidate.
 */
export const MAX_INPUT = 200;

/** How much of an input a message repeats back. */
const ECHO = 60;

/** An input as a message repeats it: cut to its first characters when it is long. */
export function echo(input: string): string {
  return input.length > ECHO ? `${input.slice(0, ECHO)}…` : input;
}

/** Levenshtein distance, for "did you mean" lists. */
function distance(a: string, b: string): number {
  const row = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    let prev = row[0]!;
    row[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const current = row[j]!;
      row[j] = Math.min(row[j]! + 1, row[j - 1]! + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = current;
    }
  }
  return row[b.length]!;
}

const byCodePoint = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);

/**
 * The `n` candidates closest to `query`, case-insensitive: those containing it first, then by edit
 * distance, ties in code-point order. Only the first `MAX_INPUT` characters of the query are
 * compared, so a long query (a custom property name from validate_usage) stays cheap.
 */
export function closest(query: string, candidates: string[], n = 5): string[] {
  const q = query.slice(0, MAX_INPUT).toLowerCase();
  return [...new Set(candidates)]
    .map((c) => {
      const lc = c.toLowerCase();
      const score = lc.includes(q) || q.includes(lc) ? -1 : distance(q, lc);
      return { c, score };
    })
    .sort((a, b) => a.score - b.score || byCodePoint(a.c, b.c))
    .slice(0, n)
    .map((x) => x.c);
}

export { byCodePoint };
