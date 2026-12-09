// Usage (from the repo root): node .claude/skills/ds-change/scripts/code-fingerprint.mjs <git-ref> [--lines <collection>]
// Prints {collection: [lineCount, hash]} for the code side; compare with the Figma side in references/parity-check.md.
// Normalized lines for every mapped Figma variable, read from the code at a git ref.
// Line: `<collection>|<mode>|<variable name>=<value>`; colours as hex (+alpha), aliases as ref:<path>.
import { execFileSync } from 'node:child_process';

const ref = process.argv[2];
const show = (p) =>
  JSON.parse(
    execFileSync('git', ['show', `${ref}:${p}`], { encoding: 'utf8', maxBuffer: 1 << 26 }),
  );
const map = show('.figma/maps/tokens.json');
const cache = {};
const file = (p) => (cache[p] ??= show(p));
const at = (json, path) => path.split('.').reduce((o, k) => (o == null ? o : o[k]), json);

const norm = (collection, v) => {
  if (typeof v === 'string' && v.startsWith('{')) return 'ref:' + v.slice(1, -1);
  if (v && typeof v === 'object' && 'hex' in v) {
    const a = v.alpha ?? 1;
    return v.hex.toLowerCase() + (a < 1 ? '@' + Math.round(a * 100) : '');
  }
  if (Array.isArray(v)) return String(v[0]);
  if (v && typeof v === 'object' && 'value' in v) return String(v.value);
  if (collection === 'Opacity') return String(Math.round(v * 100));
  return String(v);
};

const lines = [];
for (const [key, e] of Object.entries(map.variables)) {
  const col = map.collections[e.collection];
  const name = key.slice(e.collection.length + 1);
  const modes =
    e.collection === 'Color semantic'
      ? {
          Light: 'packages/tokens/tokens/color-semantic.light.tokens.json',
          Dark: 'packages/tokens/tokens/color-semantic.dark.tokens.json',
        }
      : { [col.modes[0]]: col.codeSource };
  for (const [mode, src] of Object.entries(modes)) {
    const t = at(file(src), e.code);
    lines.push(`${e.collection}|${mode}|${name}=${t ? norm(e.collection, t.$value) : 'MISSING'}`);
  }
}
lines.sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
const byCol = {};
for (const l of lines) {
  const c = l.split('|')[0];
  (byCol[c] ??= []).push(l);
}
const hash = (s) => {
  let x = 5381;
  for (let i = 0; i < s.length; i++) x = (Math.imul(x, 33) ^ s.charCodeAt(i)) >>> 0;
  return x;
};
const out = Object.fromEntries(
  Object.entries(byCol).map(([c, ls]) => [c, [ls.length, hash(ls.join('\n'))]]),
);
if (process.argv[3] === '--lines')
  console.log(lines.filter((l) => l.startsWith(process.argv[4])).join('\n'));
else console.log(JSON.stringify(out));
