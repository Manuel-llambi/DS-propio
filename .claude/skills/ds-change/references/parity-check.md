# Parity check: Figma equals `main`

Run after step 04, from an up-to-date `main`. Both sides reduce every variable to one normalized line,
`<collection>|<mode>|<variable name>=<value>`, sort the lines, and hash each collection. Equal count
and hash per collection means equal values in every mode.

Normalization (both sides): aliases as `ref:<dotted.path>`; colours as lowercase hex, plus `@<alpha%>`
when alpha < 1; opacity × 100; a font family as its first entry; dimensions as the bare number.

## Code side

```bash
node .claude/skills/ds-change/scripts/code-fingerprint.mjs main
node .claude/skills/ds-change/scripts/code-fingerprint.mjs main --lines Radius   # inspect one collection
```

It walks `.figma/maps/tokens.json`, so a variable missing from the map is missing from the check.

## Figma side

Run through `figma_execute` after `figma_get_status` and `figma_navigate` with `lock: true`:

```js
const cols = await figma.variables.getLocalVariableCollectionsAsync();
const vars = await figma.variables.getLocalVariablesAsync();
const byId = Object.fromEntries(vars.map((v) => [v.id, v]));
const hx = (c) =>
  '#' +
  [c.r, c.g, c.b]
    .map((x) =>
      Math.round(x * 255)
        .toString(16)
        .padStart(2, '0'),
    )
    .join('');
const out = {};
for (const c of cols) {
  const lines = [];
  for (const v of vars.filter((v) => v.variableCollectionId === c.id))
    for (const m of c.modes) {
      const x = v.valuesByMode[m.modeId];
      let s;
      if (x && x.type === 'VARIABLE_ALIAS') s = 'ref:' + byId[x.id].name.split('/').join('.');
      else if (v.resolvedType === 'COLOR') s = hx(x) + (x.a < 1 ? '@' + Math.round(x.a * 100) : '');
      else if (c.name === 'Opacity') s = String(Math.round(x * (x <= 1 ? 100 : 1)));
      else s = String(x);
      lines.push(c.name + '|' + m.name + '|' + v.name + '=' + s);
    }
  lines.sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
  let h = 5381;
  for (const ch of lines.join('\n')) h = (Math.imul(h, 33) ^ ch.charCodeAt(0)) >>> 0;
  out[c.name] = [lines.length, h];
}
return out;
```

## When a collection differs

Print that collection's lines on both sides (`--lines <collection>` and the Figma `lines` array) and
diff them. Fix the side that is wrong: Figma follows `main`, never the reverse.

## Components

The fingerprint covers variables only. For each component changed, read the variables bound on its
master (fills, strokes, corner radii, text properties) and compare them with the `var(--ds-*)` values
in its CSS Module on `main`. Skip nodes inside instances; they inherit from their own master.
