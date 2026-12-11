#!/usr/bin/env node
/**
 * `pnpm style-contract` — regenerate the style contract of every component (ADR 0014).
 * `pnpm style-contract:check` — fail if a committed contract is out of date.
 *
 * The contract is what a component's CSS Module says, as data another platform can read without
 * interpreting CSS: for each part, slot, variant and state, which visual property takes which
 * value. The CSS Module is the source (ADR 0014, rule 1); nothing is written by hand, and nothing
 * generates CSS or components from the contract (rule 8).
 *
 * WHAT THIS CATCHES THAT NOTHING ELSE WOULD.
 * A style change is not an error to any other tool: a CSS Module that moves a part to another
 * token, or adds a state, builds and renders. With the contract committed and checked, each of
 * those becomes a cell-by-cell diff someone regenerates and reviews on purpose. And a selector
 * written in a form the contract cannot express fails here, instead of being silently left out.
 *
 * WHAT IT WRITES
 *   packages/react/src/<entry>/<Name>.style.json   one per <Name>.module.css, beside it
 * The shape is `scripts/style-contract.schema.json`.
 *
 * A CELL is one selector of one rule: { part, slot?, except?, within?, when, order, specificity,
 * props }. `order` is the index of the rule among the rules that produced cells, in source order,
 * and `specificity` is the selector's [ids, classes, elements]: together they let a reader
 * reproduce the cascade when two cells touch the same property (ADR 0014, the quiet failure).
 *
 * ONLY VISUAL PROPERTIES (rule 4) — see VISUAL below. Every other declaration (display, flex*,
 * grid*, position, inset, transform, overflow, cursor, white-space, user-select, box-sizing,
 * content, clip-path, visibility, …) is dropped. A rule whose declarations are ALL dropped is
 * skipped before its selector is read, so a layout-only rule never needs vocabulary.
 *
 * VALUES ARE TAGGED, never bare strings (rule 5):
 *   { "token": "color.brand.default" }   var(--<tokenPrefix>-…), the path found among the token
 *                                         paths in packages/tokens/tokens/; no match fails
 *   { "keyword": "transparent" }          see KEYWORDS
 *   { "runtime": "--anchor-width" }       a custom property without the token prefix (Base UI)
 *   { "literal": "30%" }                  anything else without a function in it
 *   { "shape": "inset-ring", "width", "color" }   box-shadow: inset 0 0 0 <width> <color>
 *   { "shape": "multiply", "value", "factor" }    calc(<var> * <n>) or calc(<n> * <var>)
 * Any other function, or several values where the property takes one, fails.
 *
 * SHORTHANDS. `padding`, `margin`, `gap` and `border-radius` with one value keep their name (one
 * value for every side); with several they expand to physical longhands. `border`,
 * `border-<side>` and `outline` always split into …Width / …Style / …Color, by what each value is.
 * `background` must be a colour and becomes `backgroundColor`. `animation` keeps only its duration,
 * as `animationDuration`; `animation: none` is `{ "keyword": "none" }` there. A rule that sets a
 * shorthand and one of its longhands fails: the cell could not say which one wins.
 *
 * THE VOCABULARY (rule 6) — every selector form the extractor reads. Anything else exits non-zero
 * naming the file, the line and the selector. Widening it is a change to this file, reviewed with
 * the CSS that needs it.
 *   .part                                  the part (one class per compound)
 *   [data-<dataPrefix>-<axis>='v']         when.<axis> = 'v' (a variant)
 *   a Base UI attribute in BASE_UI_STATES  when.state, `name` or `name=value`
 *   a pseudo-class in PSEUDO_STATES        when.state
 *   :not(<states>)                         when.exceptState
 *   > svg  /  > button                     slot `icon` / `trigger`; their own states in
 *                                          when.slotState (Menubar styles its direct
 *                                          Menu.Trigger children, see its module)
 *   ::placeholder  /  ::after              slot `placeholder` / `after`
 *   > :not(svg, .part, …)                  slot `children`, minus `except` (Toast's card)
 *   :has(.child<states>)                   when.childState { part?, state, exceptState? },
 *   :has(> .child<states>)                 also with no child part: `:has(:focus-visible)`
 *   :not(:has(…same…))                     when.exceptChildState
 *   :has(.child) / :has(> .child > svg)    when.contains { part, slot? }
 *   .root<variants> .part                  the ancestor's variants become the cell's
 *   .ancestor<states> .part                within: 'ancestor', when.withinState (any ancestor
 *   (also with `>`)                        other than `root`, or one that carries states)
 *   @media (hover: hover)                  when.pointerOnly: true
 *   @media (prefers-reduced-motion: reduce)   when.reducedMotion: true
 *   @keyframes                             skipped
 * `:has` does not record whether the child is direct: the contract names parts, not DOM depth.
 *
 * DETERMINISM. Directory reads are sorted, every set is sorted with a code-point comparator, and
 * the output is formatted with the repo's Prettier config, so the check compares bytes. The
 * prefixes come from /ds.config.json; none is written here.
 */

import { existsSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import postcss from 'postcss';
import selectorParser from 'postcss-selector-parser';
import prettier from 'prettier';

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SRC_DIR = join(REPO_ROOT, 'packages', 'react', 'src');
const TOKENS_DIR = join(REPO_ROOT, 'packages', 'tokens', 'tokens');
const CONFIG = join(REPO_ROOT, 'ds.config.json');
const CSS_SUFFIX = '.module.css';
const STYLE_SUFFIX = '.style.json';
export const SCHEMA_VERSION = '1.0';

const cmp = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
const posix = (p) => p.split(String.fromCharCode(92)).join('/');
const rel = (p) => posix(relative(REPO_ROOT, p));
const camel = (prop) => prop.replace(/-([a-z])/g, (_, c) => c.toUpperCase());
const sortedUnique = (list) => [...new Set(list)].sort(cmp);

export class StyleContractError extends Error {}

// ── vocabulary tables ──────────────────────────────────────────────────────

/** Base UI data attributes read as a state. The name drops `data-`. */
export const BASE_UI_STATES = new Set([
  'active',
  'checked',
  'disabled',
  'empty',
  'highlighted',
  'indeterminate',
  'invalid',
  'orientation',
  'panel-open',
  'placeholder',
  'popup-open',
  'pressed',
  'selected',
  'side',
  'swipe-direction',
  'type',
  'unchecked',
]);

/** Pseudo-classes read as a state. The name drops the colon. */
export const PSEUDO_STATES = new Set([
  ':active',
  ':checked',
  ':disabled',
  ':first-child',
  ':focus-visible',
  ':focus-within',
  ':hover',
  ':last-child',
  ':placeholder-shown',
]);

/** Element children read as a named slot of their parent part. */
export const ELEMENT_SLOTS = new Map([
  ['svg', 'icon'],
  ['button', 'trigger'],
]);

/** Pseudo-elements read as a named slot of their part. */
export const PSEUDO_ELEMENT_SLOTS = new Map([
  ['::placeholder', 'placeholder'],
  ['::after', 'after'],
]);

/** @media conditions, each a flag on `when`. */
export const MEDIA_CONDITIONS = new Map([
  ['(hover: hover)', 'pointerOnly'],
  ['(prefers-reduced-motion: reduce)', 'reducedMotion'],
]);

/** Keys of `when` that are not variant axes; an axis by one of these names fails. */
const WHEN_KEYS = new Set([
  'state',
  'exceptState',
  'slotState',
  'withinState',
  'childState',
  'exceptChildState',
  'contains',
  'pointerOnly',
  'reducedMotion',
]);

const SIDE_PROPS = ['padding', 'margin'];
const SIDES = ['Top', 'Right', 'Bottom', 'Left'];
const CORNERS = ['TopLeft', 'TopRight', 'BottomRight', 'BottomLeft'];
const EDGE_PROPS = [
  'border',
  'border-top',
  'border-right',
  'border-bottom',
  'border-left',
  'outline',
];

/** Visual properties that take exactly one value, written under their camelCase name. */
const SINGLE = new Set([
  'color',
  'background-color',
  'border-width',
  'border-style',
  'border-color',
  ...['top', 'right', 'bottom', 'left'].flatMap((s) =>
    ['width', 'style', 'color'].map((k) => `border-${s}-${k}`),
  ),
  ...['top-left', 'top-right', 'bottom-right', 'bottom-left'].map((c) => `border-${c}-radius`),
  ...['start-start', 'start-end', 'end-start', 'end-end'].map((c) => `border-${c}-radius`),
  'outline-width',
  'outline-style',
  'outline-color',
  'outline-offset',
  'opacity',
  ...SIDE_PROPS.flatMap((p) => [
    ...['top', 'right', 'bottom', 'left'].map((s) => `${p}-${s}`),
    ...['inline-start', 'inline-end', 'block-start', 'block-end'].map((s) => `${p}-${s}`),
  ]),
  'row-gap',
  'column-gap',
  'font-family',
  'font-size',
  'font-weight',
  'line-height',
  'letter-spacing',
  'width',
  'height',
  'min-width',
  'min-height',
  'max-width',
  'max-height',
  'inline-size',
  'block-size',
  'min-inline-size',
  'min-block-size',
  'max-inline-size',
  'max-block-size',
  'transition-duration',
  'animation-duration',
  'z-index',
  'fill',
  'stroke',
]);

/** Every visual property the extractor reads; anything else is dropped (ADR 0014, rule 4). */
export const VISUAL = new Set([
  ...SINGLE,
  ...SIDE_PROPS,
  'gap',
  'border-radius',
  ...EDGE_PROPS,
  'background',
  'box-shadow',
  'animation',
]);

export const KEYWORDS = new Set([
  '0',
  'auto',
  'currentcolor',
  'dashed',
  'dotted',
  'inherit',
  'initial',
  'none',
  'normal',
  'solid',
  'transparent',
  'unset',
]);
const STYLE_KEYWORDS = new Set(['none', 'solid', 'dashed', 'dotted', 'double', 'hidden']);
const COLOR_KEYWORDS = new Set(['transparent', 'currentcolor']);

/** Shorthand -> the longhand keys it covers, to refuse a rule that sets both. */
function covered(key) {
  const out = [];
  for (const p of ['padding', 'margin']) {
    if (key === p)
      out.push(
        ...SIDES.map((s) => p + s),
        ...['InlineStart', 'InlineEnd', 'BlockStart', 'BlockEnd'].map((s) => p + s),
      );
  }
  if (key === 'gap') out.push('rowGap', 'columnGap');
  if (key === 'borderRadius')
    out.push(
      ...CORNERS.map((c) => `border${c}Radius`),
      ...['StartStart', 'StartEnd', 'EndStart', 'EndEnd'].map((c) => `border${c}Radius`),
    );
  for (const k of ['Width', 'Style', 'Color'])
    if (key === `border${k}`) out.push(...SIDES.map((s) => `border${s}${k}`));
  return out;
}

// ── tokens ─────────────────────────────────────────────────────────────────

/**
 * Every token path in the DTCG files, keyed by the custom property the token build names it
 * (`--<prefix>-<path joined with ->`). Two paths that would print the same name fail: the
 * contract could not say which one the CSS means.
 */
export function loadTokens(dir, tokenPrefix) {
  const byName = new Map();
  const files = readdirSync(dir)
    .filter((f) => f.endsWith('.tokens.json'))
    .sort(cmp);
  for (const file of files) {
    const walk = (node, path, type) => {
      const ownType = typeof node.$type === 'string' ? node.$type : type;
      if ('$value' in node) {
        const name = `--${tokenPrefix}-${path.join('-')}`;
        const dotted = path.join('.');
        const seen = byName.get(name);
        if (seen && seen.path !== dotted)
          throw new StyleContractError(
            `${name} names two tokens, ${seen.path} and ${dotted}; the contract cannot tell them apart.`,
          );
        byName.set(name, { path: dotted, type: ownType ?? null });
        return;
      }
      for (const key of Object.keys(node).sort(cmp)) {
        if (key.startsWith('$')) continue;
        const child = node[key];
        if (child && typeof child === 'object') walk(child, [...path, key], ownType);
      }
    };
    walk(JSON.parse(readFileSync(join(dir, file), 'utf8')), [], null);
  }
  return byName;
}

// ── values ─────────────────────────────────────────────────────────────────

/** Split a value on top-level whitespace; a top-level comma fails (one value per property). */
function splitValue(value, fail) {
  const parts = [];
  let depth = 0;
  let current = '';
  for (const ch of value.trim()) {
    if (ch === '(') depth++;
    if (ch === ')') depth--;
    if (depth === 0 && ch === ',') fail(`a list of values ("${value}") is not in the vocabulary`);
    if (depth === 0 && /\s/.test(ch)) {
      if (current) parts.push(current);
      current = '';
    } else current += ch;
  }
  if (current) parts.push(current);
  return parts;
}

function readVar(text, ctx, fail) {
  const m = /^var\(\s*(--[\w-]+)\s*\)$/.exec(text);
  if (!m) return null;
  const name = m[1];
  if (name.startsWith(`--${ctx.tokenPrefix}-`)) {
    const token = ctx.tokens.get(name);
    if (!token) fail(`${name} matches no token path in packages/tokens/tokens/`);
    return { token: token.path };
  }
  return { runtime: name };
}

/** One component of a value, tagged. */
function readComponent(text, ctx, fail) {
  const asVar = readVar(text, ctx, fail);
  if (asVar) return asVar;
  const calc = /^calc\((.*)\)$/.exec(text);
  if (calc) {
    const inner = calc[1].trim();
    const after = /^(var\([^()]+\))\s*\*\s*(-?\d+(?:\.\d+)?)$/.exec(inner);
    const before = /^(-?\d+(?:\.\d+)?)\s*\*\s*(var\([^()]+\))$/.exec(inner);
    const [varText, factor] = after ? [after[1], after[2]] : before ? [before[2], before[1]] : [];
    const value = varText && readVar(varText, ctx, fail);
    if (!value) fail(`"${text}" is not a calc() the vocabulary reads (a var times a number)`);
    return { shape: 'multiply', value, factor: Number(factor) };
  }
  if (KEYWORDS.has(text.toLowerCase())) return { keyword: text.toLowerCase() };
  if (text.includes('(')) fail(`"${text}" uses a function the vocabulary does not read`);
  return { literal: text };
}

/** The DTCG $type of a tagged token value, or null. */
function typeOf(tagged, ctx) {
  if (!tagged.token) return null;
  ctx.types ??= new Map([...ctx.tokens.values()].map((t) => [t.path, t.type]));
  return ctx.types.get(tagged.token) ?? null;
}

/** Which part of a border/outline shorthand a component is. */
function edgeRole(tagged, ctx) {
  if (tagged.keyword && STYLE_KEYWORDS.has(tagged.keyword)) return 'Style';
  if (tagged.keyword && COLOR_KEYWORDS.has(tagged.keyword)) return 'Color';
  if (tagged.keyword === '0') return 'Width';
  if (tagged.token) {
    const type = typeOf(tagged, ctx);
    if (type === 'color') return 'Color';
    if (type === 'dimension') return 'Width';
  }
  if (tagged.literal && /^\d+(\.\d+)?(px|rem|em)$/.test(tagged.literal)) return 'Width';
  return null;
}

/** A declaration -> [camelCase key, tagged value] pairs. */
function readDeclaration(decl, ctx, fail) {
  const prop = decl.prop.toLowerCase();
  const parts = splitValue(decl.value, fail);
  const comps = () => parts.map((p) => readComponent(p, ctx, fail));
  const one = () => {
    if (parts.length !== 1)
      fail(`${prop}: "${decl.value}" has ${parts.length} values; the property takes one`);
    return readComponent(parts[0], ctx, fail);
  };

  if (SINGLE.has(prop)) return [[camel(prop), one()]];

  if (SIDE_PROPS.includes(prop) || prop === 'border-radius' || prop === 'gap') {
    const c = comps();
    const max = prop === 'gap' ? 2 : 4;
    if (c.length < 1 || c.length > max || parts.includes('/'))
      fail(`${prop}: "${decl.value}" is not a form the vocabulary reads`);
    if (c.length === 1) return [[camel(prop), c[0]]];
    if (prop === 'gap')
      return [
        ['rowGap', c[0]],
        ['columnGap', c[1]],
      ];
    // CSS's 1-to-4 value expansion: top, right, bottom, left (corners clockwise from top-left).
    const four = [c[0], c[1], c[2] ?? c[0], c[3] ?? c[1]];
    const names =
      prop === 'border-radius'
        ? CORNERS.map((k) => `border${k}Radius`)
        : SIDES.map((s) => prop + s);
    return names.map((n, i) => [n, four[i]]);
  }

  if (EDGE_PROPS.includes(prop)) {
    const out = [];
    const seen = new Set();
    for (const tagged of comps()) {
      const role = edgeRole(tagged, ctx);
      if (!role || seen.has(role))
        fail(`${prop}: cannot tell what ${JSON.stringify(tagged)} is in "${decl.value}"`);
      seen.add(role);
      out.push([camel(prop) + role, tagged]);
    }
    return out;
  }

  if (prop === 'background') {
    const tagged = one();
    if (edgeRole(tagged, ctx) !== 'Color')
      fail(`background: "${decl.value}" is not a colour; only a colour is read from it`);
    return [['backgroundColor', tagged]];
  }

  if (prop === 'box-shadow') {
    if (parts.length === 1) return [['boxShadow', one()]];
    const [inset, ...rest] = parts;
    if (inset === 'inset' && rest.length === 5 && rest.slice(0, 3).every((p) => p === '0')) {
      const width = readComponent(rest[3], ctx, fail);
      const color = readComponent(rest[4], ctx, fail);
      return [['boxShadow', { shape: 'inset-ring', width, color }]];
    }
    fail(`box-shadow: "${decl.value}" is not a named shape; add one before using it`);
  }

  if (prop === 'animation') {
    if (parts.length === 1 && parts[0].toLowerCase() === 'none')
      return [['animationDuration', { keyword: 'none' }]];
    const times = [];
    for (const p of parts) {
      if (/^-?\d+(\.\d+)?m?s$/.test(p)) times.push({ literal: p });
      else if (p.startsWith('var(') || p.startsWith('calc(')) {
        const tagged = readComponent(p, ctx, fail);
        const inner = tagged.shape === 'multiply' ? tagged.value : tagged;
        if (typeOf(inner, ctx) !== 'duration')
          fail(`animation: "${p}" is not a duration token in "${decl.value}"`);
        times.push(tagged);
      }
    }
    if (times.length !== 1)
      fail(`animation: "${decl.value}" needs exactly one time, its duration, to be read`);
    return [['animationDuration', times[0]]];
  }

  fail(`${prop} is visual but has no reader`);
}

// ── selectors ──────────────────────────────────────────────────────────────

const parseSelector = (text) => selectorParser().astSync(text);

/** Split a selector's nodes into compounds and the combinators between them. */
function compounds(selector) {
  const out = [{ nodes: [], combinator: null }];
  for (const node of selector.nodes) {
    if (node.type === 'combinator') out.push({ nodes: [], combinator: node.value.trim() || ' ' });
    else if (node.type !== 'comment') out[out.length - 1].nodes.push(node);
  }
  return out;
}

/** [ids, classes, elements] of a selector, per Selectors Level 4. */
export function specificity(selector) {
  const total = [0, 0, 0];
  const add = (s) => s.forEach((v, i) => (total[i] += v));
  for (const node of selector.nodes) {
    if (node.type === 'id') total[0]++;
    else if (node.type === 'class' || node.type === 'attribute') total[1]++;
    else if (node.type === 'tag') total[2]++;
    else if (node.type === 'pseudo') {
      if (node.value.startsWith('::')) total[2]++;
      else if ([':not', ':has', ':is'].includes(node.value)) {
        const inner = node.nodes.map(specificity);
        add(inner.reduce((a, b) => (cmpSpec(a, b) >= 0 ? a : b), [0, 0, 0]));
      } else if (node.value !== ':where') total[1]++;
    }
  }
  return total;
}
const cmpSpec = (a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2];

/** A state from one simple selector, or null when it is not one. */
function readState(node, ctx, fail) {
  if (node.type === 'pseudo' && PSEUDO_STATES.has(node.value)) return node.value.slice(1);
  if (node.type === 'attribute' && node.attribute.startsWith('data-')) {
    const name = node.attribute.slice('data-'.length);
    if (name.startsWith(`${ctx.dataPrefix}-`)) return null;
    if (!BASE_UI_STATES.has(name))
      fail(`[${node.attribute}] is not a Base UI state the vocabulary reads`);
    if (!node.operator) return name;
    if (node.operator !== '=' || node.insensitive)
      fail(`[${node.attribute}${node.operator}…] is not a form the vocabulary reads`);
    return `${name}=${node.value}`;
  }
  return null;
}

/** A variant from one simple selector: [axis, value], or null. */
function readVariant(node, ctx, fail) {
  if (node.type !== 'attribute') return null;
  const prefix = `data-${ctx.dataPrefix}-`;
  if (!node.attribute.startsWith(prefix)) return null;
  const axis = node.attribute.slice(prefix.length);
  if (node.operator !== '=' || node.insensitive || node.value === undefined)
    fail(`[${node.attribute}] must be matched with ='value' to be a variant`);
  if (WHEN_KEYS.has(axis)) fail(`the variant axis "${axis}" collides with a key of \`when\``);
  return [axis, node.value];
}

/** The inside of :has(…) -> { kind: 'childState' | 'contains', value }. */
function readHas(pseudo, ctx, fail) {
  if (pseudo.nodes.length !== 1) fail(`${pseudo} lists several selectors`);
  const parts = compounds(pseudo.nodes[0]);
  // A relative selector starting with `>` parses as an empty first compound.
  if (!parts[0].nodes.length && parts[1]?.combinator === '>') parts.shift();
  const [first, second, ...more] = parts;
  if (more.length) fail(`${pseudo} is deeper than the vocabulary reads`);

  let part;
  const state = [];
  const exceptState = [];
  for (const node of first.nodes) {
    if (node.type === 'class') {
      if (part) fail(`${pseudo} names two classes in one compound`);
      part = node.value;
    } else if (node.type === 'pseudo' && node.value === ':not') {
      exceptState.push(...readNotStates(node, ctx, fail));
    } else {
      const s = readState(node, ctx, fail);
      if (s === null) fail(`"${node}" inside ${pseudo} is not in the vocabulary`);
      state.push(s);
    }
  }

  if (second) {
    const slot = second.nodes.length === 1 && second.nodes[0].type === 'tag';
    const name = slot && ELEMENT_SLOTS.get(second.nodes[0].value);
    if (second.combinator !== '>' || !name || !part || state.length || exceptState.length)
      fail(`${pseudo} is not a form the vocabulary reads`);
    return { kind: 'contains', value: { part, slot: name } };
  }
  if (!state.length && !exceptState.length) {
    if (!part) fail(`${pseudo} names neither a part nor a state`);
    return { kind: 'contains', value: { part } };
  }
  const value = {};
  if (part) value.part = part;
  if (state.length) value.state = sortedUnique(state);
  if (exceptState.length) value.exceptState = sortedUnique(exceptState);
  return { kind: 'childState', value };
}

/** The states inside :not(…), each a state the vocabulary reads. */
function readNotStates(pseudo, ctx, fail) {
  const out = [];
  for (const inner of pseudo.nodes) {
    if (inner.nodes.length !== 1) fail(`${pseudo} is not a list of single states`);
    const s = readState(inner.nodes[0], ctx, fail);
    if (s === null) fail(`"${inner}" inside ${pseudo} is not a state the vocabulary reads`);
    out.push(s);
  }
  return out;
}

/** One compound with a part: the subject, or its ancestor. */
function readPartCompound(compound, ctx, fail, role) {
  const out = { part: null, variants: [], state: [], exceptState: [], pseudoElement: null };
  for (const node of compound.nodes) {
    if (node.type === 'class') {
      if (out.part) fail(`two classes in one compound ("${out.part}", "${node.value}")`);
      out.part = node.value;
      continue;
    }
    if (out.pseudoElement) fail(`"${node}" after a pseudo-element is not in the vocabulary`);
    const variant = readVariant(node, ctx, fail);
    if (variant) {
      out.variants.push(variant);
      continue;
    }
    const state = readState(node, ctx, fail);
    if (state !== null) {
      out.state.push(state);
      continue;
    }
    if (node.type === 'pseudo' && node.value === ':not') {
      const only = node.nodes.length === 1 && node.nodes[0].nodes.length === 1;
      const inner = only && node.nodes[0].nodes[0];
      if (inner?.type === 'pseudo' && inner.value === ':has') {
        if (role !== 'subject') fail(`${node} on an ancestor is not in the vocabulary`);
        const has = readHas(inner, ctx, fail);
        if (has.kind !== 'childState') fail(`${node} is not in the vocabulary`);
        if (out.exceptChildState) fail('two :not(:has(…)) in one compound');
        out.exceptChildState = has.value;
      } else out.exceptState.push(...readNotStates(node, ctx, fail));
      continue;
    }
    if (node.type === 'pseudo' && node.value === ':has') {
      if (role !== 'subject') fail(`${node} on an ancestor is not in the vocabulary`);
      const has = readHas(node, ctx, fail);
      if (out[has.kind]) fail(`two :has(…) of the same kind in one compound`);
      out[has.kind] = has.value;
      continue;
    }
    if (node.type === 'pseudo' && PSEUDO_ELEMENT_SLOTS.has(node.value)) {
      if (role !== 'subject') fail(`${node} on an ancestor is not in the vocabulary`);
      out.pseudoElement = PSEUDO_ELEMENT_SLOTS.get(node.value);
      continue;
    }
    fail(`"${node}" is not in the vocabulary`);
  }
  if (!out.part) fail(`a compound without a part class ("${compound.nodes.join('')}")`);
  return out;
}

/** The compound after `>` that names a slot of the subject. */
function readSlotCompound(compound, ctx, fail) {
  const [head, ...rest] = compound.nodes;
  if (head?.type === 'pseudo' && head.value === ':not' && !rest.length) {
    const except = head.nodes.map((inner) => {
      const node = inner.nodes.length === 1 && inner.nodes[0];
      if (node?.type === 'tag' && ELEMENT_SLOTS.has(node.value))
        return { slot: ELEMENT_SLOTS.get(node.value) };
      if (node?.type === 'class') return { part: node.value };
      fail(`"${inner}" inside ${head} is not a part or a slot`);
    });
    return { slot: 'children', except, state: [] };
  }
  if (head?.type !== 'tag' || !ELEMENT_SLOTS.has(head.value))
    fail(`the child "${compound.nodes.join('')}" is not a slot the vocabulary reads`);
  const state = rest.map((node) => {
    const s = readState(node, ctx, fail);
    if (s === null) fail(`"${node}" on the ${head.value} slot is not in the vocabulary`);
    return s;
  });
  return { slot: ELEMENT_SLOTS.get(head.value), state };
}

/** One selector -> the cell's identity: part, slot, within, when. */
export function readSelector(selector, ctx, fail) {
  const parts = compounds(selector);
  const subjectAt = parts.findLastIndex((c) => c.nodes.some((n) => n.type === 'class'));
  if (subjectAt === -1) fail('the selector names no part');
  if (subjectAt > 1) fail('more than one ancestor is not in the vocabulary');
  const after = parts.slice(subjectAt + 1);
  if (after.length > 1) fail('more than one compound after the part is not in the vocabulary');

  const subject = readPartCompound(parts[subjectAt], ctx, fail, 'subject');
  const ancestor = subjectAt === 1 ? readPartCompound(parts[0], ctx, fail, 'ancestor') : null;
  if (ancestor && ![' ', '>'].includes(parts[1].combinator))
    fail(`the combinator "${parts[1].combinator}" is not in the vocabulary`);

  let slot = null;
  if (after.length) {
    if (after[0].combinator !== '>') fail('a slot must be a direct child (`>`)');
    if (subject.pseudoElement) fail('a pseudo-element and a child slot together');
    slot = readSlotCompound(after[0], ctx, fail);
  }

  const cell = { part: subject.part };
  if (slot) cell.slot = slot.slot;
  else if (subject.pseudoElement) cell.slot = subject.pseudoElement;
  if (slot?.except) cell.except = slot.except;
  const withinNeeded =
    ancestor && (ancestor.part !== 'root' || ancestor.state.length || ancestor.exceptState.length);
  if (withinNeeded) cell.within = ancestor.part;

  const when = {};
  for (const [axis, value] of [...(ancestor?.variants ?? []), ...subject.variants]) {
    if (axis in when && when[axis] !== value) fail(`the axis "${axis}" is given two values`);
    when[axis] = value;
  }
  const put = (key, list) => list.length && (when[key] = sortedUnique(list));
  put('state', subject.state);
  put('exceptState', subject.exceptState);
  put('slotState', slot?.state ?? []);
  if (withinNeeded) {
    put('withinState', ancestor.state);
    if (ancestor.exceptState.length) fail('an ancestor :not(…) is not in the vocabulary');
  }
  if (subject.childState) when.childState = subject.childState;
  if (subject.exceptChildState) when.exceptChildState = subject.exceptChildState;
  if (subject.contains) when.contains = subject.contains;
  cell.when = when;
  return cell;
}

// ── one module ─────────────────────────────────────────────────────────────

/** Is the rule inside @keyframes? Other at-rules are read as conditions or fail. */
function conditionsOf(rule, fail) {
  const flags = {};
  for (let p = rule.parent; p && p.type !== 'root'; p = p.parent) {
    if (p.type === 'atrule' && p.name === 'keyframes') return null;
    if (p.type === 'rule') fail('a nested rule is not in the vocabulary');
    if (p.type === 'atrule' && p.name === 'media') {
      const params = p.params.replace(/\s+/g, ' ').replace(/\(\s*/g, '(').replace(/\s*\)/g, ')');
      const flag = MEDIA_CONDITIONS.get(params);
      if (!flag) fail(`@media ${p.params} is not a condition the vocabulary reads`);
      flags[flag] = true;
    } else if (p.type === 'atrule') fail(`@${p.name} is not in the vocabulary`);
  }
  return flags;
}

/**
 * Extract the cells of one CSS Module. `ctx` = { tokens, tokenPrefix, dataPrefix, file }.
 * Throws StyleContractError naming the file, line and selector on anything outside the vocabulary.
 */
export function extractCells(css, ctx) {
  const root = postcss.parse(css, { from: ctx.file });
  const cells = [];
  let order = 0;
  root.walkAtRules((at) => {
    if (!['media', 'keyframes'].includes(at.name))
      throw new StyleContractError(
        `${ctx.file}:${at.source.start.line}: @${at.name} is not in the vocabulary`,
      );
  });
  root.walkRules((rule) => {
    const where = `${ctx.file}:${rule.source.start.line}`;
    const failRule = (message) => {
      throw new StyleContractError(`${where} \`${rule.selector}\`: ${message}`);
    };
    const flags = conditionsOf(rule, failRule);
    if (flags === null) return;
    const visual = rule.nodes.filter(
      (n) => n.type === 'decl' && VISUAL.has(n.prop.toLowerCase()) && !n.prop.startsWith('--'),
    );
    if (!visual.length) return; // layout only: skipped before the selector is read.

    const props = {};
    for (const decl of visual) {
      const failDecl = (message) =>
        failRule(`line ${decl.source.start.line}, ${decl.prop}: ${message}`);
      if (decl.important) failDecl('!important is not in the vocabulary');
      for (const [key, value] of readDeclaration(decl, ctx, failDecl)) {
        if (key in props) failDecl(`${key} is set twice in one rule`);
        props[key] = value;
      }
    }
    for (const key of Object.keys(props))
      for (const longhand of covered(key))
        if (longhand in props)
          failRule(`sets ${key} and its longhand ${longhand}; the cell could not say which wins`);
    const sortedProps = Object.fromEntries(
      Object.keys(props)
        .sort(cmp)
        .map((k) => [k, props[k]]),
    );

    let ast;
    try {
      ast = parseSelector(rule.selector);
    } catch (error) {
      failRule(`does not parse: ${error.message}`);
    }
    for (const selector of ast.nodes) {
      const failSelector = (message) => failRule(`${message} (in \`${String(selector).trim()}\`)`);
      const cell = readSelector(selector, ctx, failSelector);
      Object.assign(cell.when, flags);
      cells.push({
        ...cell,
        when: sortWhen(cell.when),
        order,
        specificity: specificity(selector),
        props: sortedProps,
      });
    }
    order++;
  });
  return cells;
}

/** Variant axes first, sorted; then the fixed keys in WHEN_KEYS order. */
function sortWhen(when) {
  const axes = Object.keys(when)
    .filter((k) => !WHEN_KEYS.has(k))
    .sort(cmp);
  const fixed = [...WHEN_KEYS].filter((k) => k in when);
  return Object.fromEntries([...axes, ...fixed].map((k) => [k, when[k]]));
}

export function contractFor(css, ctx, { entry, name }) {
  return {
    _doc: `GENERATED by \`pnpm style-contract\` from ${name}${CSS_SUFFIX}. Do not edit; \`pnpm style-contract:check\` fails when it drifts.`,
    _schema: SCHEMA_VERSION,
    module: entry,
    cells: extractCells(css, ctx),
  };
}

// ── the repository ─────────────────────────────────────────────────────────

/** Every CSS Module under packages/react/src/<entry>/, sorted. */
function cssModules() {
  const found = [];
  for (const entry of readdirSync(SRC_DIR).sort(cmp)) {
    const dir = join(SRC_DIR, entry);
    if (!statSync(dir).isDirectory()) continue;
    for (const f of readdirSync(dir).sort(cmp))
      if (f.endsWith(CSS_SUFFIX))
        found.push({ entry, name: basename(f, CSS_SUFFIX), file: join(dir, f) });
  }
  return found;
}

function existingStyleFiles() {
  const found = [];
  for (const entry of readdirSync(SRC_DIR).sort(cmp)) {
    const dir = join(SRC_DIR, entry);
    if (!statSync(dir).isDirectory()) continue;
    for (const f of readdirSync(dir).sort(cmp))
      if (f.endsWith(STYLE_SUFFIX)) found.push(join(dir, f));
  }
  return found;
}

/** Render every contract: absolute path -> formatted file content. Throws on any failure. */
export async function renderAll() {
  const config = JSON.parse(readFileSync(CONFIG, 'utf8'));
  const { tokenPrefix, dataPrefix } = config;
  const tokens = loadTokens(TOKENS_DIR, tokenPrefix);
  const out = new Map();
  const failures = [];
  for (const m of cssModules()) {
    const ctx = { tokens, tokenPrefix, dataPrefix, file: rel(m.file) };
    let data;
    try {
      data = contractFor(readFileSync(m.file, 'utf8'), ctx, m);
    } catch (error) {
      if (!(error instanceof StyleContractError)) throw error;
      failures.push(error.message);
      continue;
    }
    const target = join(dirname(m.file), m.name + STYLE_SUFFIX);
    const prettierConfig = (await prettier.resolveConfig(target)) ?? {};
    out.set(
      target,
      await prettier.format(JSON.stringify(data), { ...prettierConfig, filepath: target }),
    );
  }
  if (failures.length) throw new StyleContractError(failures.join('\n'));
  return out;
}

/** Counts for the summary line: modules, cells and values by tag. */
export function summarize(files) {
  const tags = { token: 0, keyword: 0, runtime: 0, literal: 0, shape: 0 };
  let cells = 0;
  for (const content of files.values()) {
    const data = JSON.parse(content);
    cells += data.cells.length;
    for (const cell of data.cells)
      for (const value of Object.values(cell.props))
        tags[value.shape ? 'shape' : Object.keys(value)[0]]++;
  }
  return { modules: files.size, cells, tags };
}

async function main() {
  const check = process.argv.includes('--check');
  let expected;
  try {
    expected = await renderAll();
  } catch (error) {
    if (!(error instanceof StyleContractError)) throw error;
    console.error(`style-contract failed — outside the vocabulary (ADR 0014, rule 6):\n`);
    for (const line of error.message.split('\n')) console.error(`  ${line}`);
    console.error(
      '\nRewrite the selector in a form the vocabulary reads, or widen the vocabulary in ' +
        'scripts/style-contract.mjs together with the CSS that needs it.',
    );
    process.exit(1);
  }
  const stale = existingStyleFiles().filter((f) => !expected.has(f));
  const s = summarize(expected);
  const summary =
    `${s.cells} cell(s) in ${s.modules} module(s); values: ` +
    Object.entries(s.tags)
      .map(([k, v]) => `${k} ${v}`)
      .join(', ');

  if (check) {
    const problems = [];
    for (const [file, content] of expected) {
      if (!existsSync(file)) problems.push(`${rel(file)}: missing`);
      else if (readFileSync(file, 'utf8').replace(/\r\n/g, '\n') !== content)
        problems.push(
          `${rel(file)}: differs from what ${basename(file, STYLE_SUFFIX)}${CSS_SUFFIX} produces`,
        );
    }
    for (const file of stale)
      problems.push(`${rel(file)}: no CSS Module produces this file any more`);
    if (problems.length) {
      console.error('style-contract:check failed — a contract does not match its CSS Module.\n');
      for (const line of problems) console.error(`  ${line}`);
      console.error(
        '\nIf the style change is intended, run `pnpm style-contract` and commit the result.',
      );
      process.exit(1);
    }
    console.log(`style-contract:check OK — ${summary}.`);
    return;
  }

  let written = 0;
  for (const [file, content] of expected) {
    const current = existsSync(file) ? readFileSync(file, 'utf8').replace(/\r\n/g, '\n') : null;
    if (current === content) continue;
    writeFileSync(file, content);
    written++;
  }
  for (const file of stale) rmSync(file);
  console.log(
    `style-contract — ${summary}. ` +
      (written || stale.length
        ? `Wrote ${written} file(s), removed ${stale.length}.`
        : 'Already current.'),
  );
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href)
  await main();
