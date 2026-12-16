/**
 * A failure the caller can fix: an unknown name, a filter without the section it filters. Tools
 * turn it into an `isError` result whose message names the next call to make.
 */
export class ToolInputError extends Error {}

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
 * distance, ties in code-point order.
 */
export function closest(query: string, candidates: string[], n = 5): string[] {
  const q = query.toLowerCase();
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
