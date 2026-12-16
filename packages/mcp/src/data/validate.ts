/**
 * validate_usage: scan CSS, CSS Modules and literal values in TSX `style={{ … }}` objects (OQ8) for
 * hardcoded design values a token carries, and for token references that do not exist. JSX props
 * are not checked (OQ7); Tailwind, CSS-in-JS and SCSS are not read.
 *
 * The scanner is deliberately tolerant: it never throws on malformed input. What it could not read
 * is reported as `partial: true`, and a value computed from a variable or an expression is neither
 * evaluated nor flagged.
 */
import { bundle, type Token } from './bundle.js';
import { byCodePoint, closest } from './errors.js';
import { cssUse, cssVar } from './naming.js';
import { holdsValue, nearest, tokenByCssVar, tokens, type Category, type Theme } from './tokens.js';
import { normalizeText, parseValue, type Parsed } from './values.js';

export const MAX_CODE = 50_000;
/** How many nearest tokens an off-scale value or an unknown reference suggests. */
const NEAREST = 2;
/** How many exact tokens a hardcoded value suggests at most. */
const EXACT = 6;

type Severity = 'error' | 'warning';
type Rule = 'hardcoded-value' | 'off-scale' | 'unknown-token' | 'unprefixed-reference';

interface Suggestion {
  token: string;
  use: string;
  exact: boolean;
  note?: string;
}

export interface Finding {
  line: number;
  column: number;
  property: string;
  found: string;
  rule: Rule;
  severity: Severity;
  suggest: Suggestion[];
}

/** One declaration to check: a property, its value, and where the value starts in the code. */
interface Declaration {
  property: string;
  /** The CSS property name (kebab-case) the category is read from. */
  cssProperty: string;
  value: string;
  offset: number;
  /** A bare number from TSX that React prints as px. */
  reactPx?: boolean;
}

// ---- positions ----------------------------------------------------------------------------------

function locator(code: string) {
  const starts = [0];
  for (let i = 0; i < code.length; i++) if (code[i] === '\n') starts.push(i + 1);
  return (offset: number) => {
    let lo = 0;
    let hi = starts.length - 1;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (starts[mid]! <= offset) lo = mid;
      else hi = mid - 1;
    }
    return { line: lo + 1, column: offset - starts[lo]! + 1 };
  };
}

// ---- CSS ------------------------------------------------------------------------------------------

const IMPORTANT = '!important';

/** Blank out comments, keeping every offset. Returns whether a comment was left open. */
function stripComments(code: string): { text: string; open: boolean } {
  let open = false;
  const text = code.replace(/\/\*[\s\S]*?(\*\/|$)/g, (m, end) => {
    if (!end) open = true;
    return m.replace(/[^\n]/g, ' ');
  });
  return { text, open };
}

/**
 * Every `property: value` statement of a stylesheet, at any depth, nested rules included. A bare
 * list of declarations (no selector) is read too.
 */
function cssDeclarations(code: string): { declarations: Declaration[]; partial: boolean } {
  const { text, open } = stripComments(code);
  const declarations: Declaration[] = [];
  let depth = 0;
  let partial = open;
  let start = 0;
  let quote: string | null = null;
  let parens = 0;

  const flush = (end: number) => {
    const statement = text.slice(start, end);
    const m = /^(\s*)(--[A-Za-z0-9_-]+|-?[A-Za-z][A-Za-z-]*)(\s*):([\s\S]*)$/.exec(statement);
    if (m && !m[4]!.trim().startsWith(':')) {
      const raw = m[4]!;
      const lead = raw.length - raw.trimStart().length;
      // Trim, then strip a trailing `!important`: an unanchored `\s*!important$` regex rescans a
      // long whitespace run from every position (quadratic).
      let value = raw.trim();
      if (value.slice(-IMPORTANT.length).toLowerCase() === IMPORTANT)
        value = value.slice(0, -IMPORTANT.length).trimEnd();
      if (value) {
        declarations.push({
          property: m[2]!,
          cssProperty: m[2]!.toLowerCase(),
          value,
          offset: start + m[1]!.length + m[2]!.length + m[3]!.length + 1 + lead,
        });
      }
    }
  };

  for (let i = 0; i < text.length; i++) {
    const c = text[i]!;
    if (quote) {
      if (c === '\\') i++;
      else if (c === quote) quote = null;
      continue;
    }
    if (c === '"' || c === "'") quote = c;
    else if (c === '(') parens++;
    else if (c === ')') parens = Math.max(0, parens - 1);
    else if (parens > 0) continue;
    else if (c === '{') {
      depth++;
      start = i + 1; // the text before `{` was a selector or an at-rule prelude
    } else if (c === '}') {
      flush(i);
      if (depth === 0) partial = true;
      depth = Math.max(0, depth - 1);
      start = i + 1;
    } else if (c === ';') {
      flush(i);
      start = i + 1;
    }
  }
  if (quote || parens > 0 || depth > 0) partial = true;
  // A trailing statement with no `;` (a bare declaration, or an unclosed block).
  if (text.slice(start).trim()) flush(text.length);
  return { declarations, partial };
}

// ---- TSX --------------------------------------------------------------------------------------------

/** React's unitless style properties: a bare number on these is not px. */
const UNITLESS = new Set([
  'animationIterationCount',
  'aspectRatio',
  'borderImageOutset',
  'borderImageSlice',
  'borderImageWidth',
  'boxFlex',
  'boxFlexGroup',
  'boxOrdinalGroup',
  'columnCount',
  'columns',
  'flex',
  'flexGrow',
  'flexPositive',
  'flexShrink',
  'flexNegative',
  'flexOrder',
  'gridArea',
  'gridRow',
  'gridRowEnd',
  'gridRowSpan',
  'gridRowStart',
  'gridColumn',
  'gridColumnEnd',
  'gridColumnSpan',
  'gridColumnStart',
  'fontWeight',
  'lineClamp',
  'lineHeight',
  'opacity',
  'order',
  'orphans',
  'scale',
  'tabSize',
  'widows',
  'zIndex',
  'zoom',
  'fillOpacity',
  'floodOpacity',
  'stopOpacity',
  'strokeDasharray',
  'strokeDashoffset',
  'strokeMiterlimit',
  'strokeOpacity',
  'strokeWidth',
]);

const kebab = (camel: string) =>
  camel.startsWith('--') ? camel : camel.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);

/** The end of a `{ … }` object starting at `open`, skipping strings; -1 when it never closes. */
function matchBrace(code: string, open: number): number {
  let depth = 0;
  let quote: string | null = null;
  for (let i = open; i < code.length; i++) {
    const c = code[i]!;
    if (quote) {
      if (c === '\\') i++;
      else if (c === quote) quote = null;
      continue;
    }
    if (c === '"' || c === "'" || c === '`') quote = c;
    else if (c === '{') depth++;
    else if (c === '}' && --depth === 0) return i;
  }
  return -1;
}

/** Split an object body on top-level commas, keeping each entry's offset. */
function entries(body: string, base: number): { text: string; offset: number }[] {
  const out: { text: string; offset: number }[] = [];
  let depth = 0;
  let quote: string | null = null;
  let start = 0;
  for (let i = 0; i <= body.length; i++) {
    const c = body[i];
    if (quote) {
      if (c === '\\') i++;
      else if (c === quote) quote = null;
      continue;
    }
    if (c === '"' || c === "'" || c === '`') quote = c;
    else if (c === '{' || c === '(' || c === '[') depth++;
    else if (c === '}' || c === ')' || c === ']') depth--;
    else if ((c === ',' && depth === 0) || c === undefined) {
      out.push({ text: body.slice(start, i), offset: base + start });
      start = i + 1;
    }
  }
  return out;
}

/**
 * The content of a whole string literal: `'…'` or `"…"` in which every inner quote of its kind is
 * escaped, or a template literal with no `${`. `null` when the value is anything else. A loop, not
 * a regex: a regex whose escape and plain-character branches both take a backslash backtracks
 * exponentially on a run of backslashes.
 */
function stringLiteral(raw: string): string | null {
  const q = raw[0];
  if (raw.length < 2 || raw[raw.length - 1] !== q) return null;
  const content = raw.slice(1, -1);
  if (q === '`') return /[`$]/.test(content) ? null : content;
  if (q !== "'" && q !== '"') return null;
  for (let i = 0; i < content.length; i++)
    if (content[i] === q && content[i - 1] !== '\\') return null;
  return content;
}

/** An object key and the `:` after it; the value is the rest of the entry. */
const KEY = /^(\s*)(?:(['"])([^'"]+)\2|([A-Za-z_$][\w$]*))(\s*):(\s*)/;
const NUMBER_LITERAL = /^-?(?:\d+\.?\d*|\.\d+)$/;

/** The literal values of every `style={{ … }}` object. Other expressions are not evaluated. */
function tsxDeclarations(code: string): { declarations: Declaration[]; partial: boolean } {
  const declarations: Declaration[] = [];
  let partial = false;
  for (const m of code.matchAll(/\bstyle\s*=\s*\{\s*\{/g)) {
    const open = m.index! + m[0].length - 1;
    const close = matchBrace(code, open);
    if (close === -1) {
      partial = true;
      continue;
    }
    for (const entry of entries(code.slice(open + 1, close), open + 1)) {
      const kv = KEY.exec(entry.text);
      if (!kv) continue; // a spread or a shorthand property: not a literal
      const property = kv[3] ?? kv[4]!;
      // trimEnd, not a lazy `([\s\S]*?)\s*$`, which is quadratic on a long whitespace run.
      const rawValue = entry.text.slice(kv[0].length).trimEnd();
      const valueOffset =
        entry.offset +
        kv[1]!.length +
        (kv[3] ? kv[3].length + 2 : kv[4]!.length) +
        kv[5]!.length +
        1 +
        kv[6]!.length;
      const value = stringLiteral(rawValue);
      if (value !== null) {
        if (value.trim())
          declarations.push({
            property,
            cssProperty: kebab(property),
            value: value.trim(),
            offset: valueOffset + 1 + (value.length - value.trimStart().length),
          });
      } else if (NUMBER_LITERAL.test(rawValue)) {
        declarations.push({
          property,
          cssProperty: kebab(property),
          value: rawValue,
          offset: valueOffset,
          reactPx: !UNITLESS.has(property) && !property.startsWith('--'),
        });
      }
    }
  }
  return { declarations, partial };
}

// ---- property -> category -----------------------------------------------------------------------

const COLOR_PROPS =
  /^(color|background|background-color|border-color|border-(top|right|bottom|left|block|inline)(-start|-end)?-color|fill|stroke)$/;

/**
 * The token categories a value of this kind is matched against for this property, in order. The
 * same number is several tokens (`16px` is spacing.16, size.16, font-size.16 and line-height.16),
 * so the property decides. `null`: the value is not read for this property.
 */
function categoriesFor(prop: string, kind: Parsed['kind']): Category[] | null {
  if (kind === 'color') {
    if (COLOR_PROPS.test(prop) || /^border(-(top|right|bottom|left))?$/.test(prop))
      return ['color'];
    return null;
  }
  if (kind === 'length') {
    if (/^(padding|margin|inset)(-|$)/.test(prop) || /^(gap|row-gap|column-gap)$/.test(prop))
      return ['spacing'];
    if (/^(min-|max-)?(width|height)$/.test(prop)) return ['size', 'panel-width'];
    if (/^border(-(top|bottom|start|end)-(left|right|start|end))?-radius$/.test(prop))
      return ['radius'];
    if (/^border(-(top|right|bottom|left|block|inline)(-start|-end)?)?-width$/.test(prop))
      return ['border-width'];
    if (/^border(-(top|right|bottom|left))?$/.test(prop)) return ['border-width'];
    if (prop === 'font-size') return ['font-size'];
    if (prop === 'line-height') return ['line-height'];
    return null;
  }
  if (kind === 'time') {
    if (/^(transition|animation)(-duration|-delay)?$/.test(prop)) return ['duration'];
    return null;
  }
  if (prop === 'font-weight') return ['font-weight'];
  if (prop === 'opacity') return ['opacity'];
  if (prop === 'z-index') return ['z-index'];
  return null;
}

// ---- scanning a value ---------------------------------------------------------------------------

interface Piece {
  text: string;
  /** Offset of the piece inside the value. */
  at: number;
  kind: 'literal' | 'var';
}

/** Split a value into the literals it holds and the var() references it makes. */
function pieces(value: string): Piece[] {
  const out: Piece[] = [];
  const re = /([A-Za-z-]+)\(|#[0-9A-Fa-f]+\b|[-+]?(?:\d+\.?\d*|\.\d+)[A-Za-z%]*/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(value))) {
    if (m[1] !== undefined) {
      const name = m[1].toLowerCase();
      const open = m.index + m[0].length - 1;
      let depth = 0;
      let end = value.length - 1;
      for (let i = open; i < value.length; i++) {
        if (value[i] === '(') depth++;
        else if (value[i] === ')' && --depth === 0) {
          end = i;
          break;
        }
      }
      const whole = value.slice(m.index, end + 1);
      if (name === 'var') out.push({ text: whole, at: m.index, kind: 'var' });
      else if (/^(rgba?|hsla?)$/.test(name))
        out.push({ text: whole, at: m.index, kind: 'literal' });
      else {
        // Any other function is an expression (calc(), a gradient, a transform): it is not
        // evaluated, and only the references inside it are read.
        for (const v of whole.matchAll(/var\(\s*--[A-Za-z0-9_-]+[^)]*\)/g))
          out.push({ text: v[0], at: m.index + v.index!, kind: 'var' });
      }
      re.lastIndex = end + 1;
      continue;
    }
    // A number glued to a word (`h1`, `translate3d`) is not a value.
    const before = value[m.index - 1];
    if (before && /[A-Za-z_-]/.test(before) && !m[0].startsWith('-')) continue;
    out.push({ text: m[0], at: m.index, kind: 'literal' });
  }
  return out;
}

const suggestion = (t: Token, exact: boolean): Suggestion => {
  const s: Suggestion = { token: t.path, use: cssUse(t.path), exact };
  if (t.tier === 'primitive') s.note = 'primitive; prefer the semantic role';
  return s;
};

function semanticFirst(list: Token[]): Token[] {
  return [
    ...list.filter((t) => t.tier === 'semantic'),
    ...list.filter((t) => t.tier !== 'semantic'),
  ];
}

/**
 * Whether a literal is never a finding. Zero is one; keywords (`auto`, `inherit`, `currentColor`,
 * `transparent`) and percentages never reach here, because they are not read as values.
 */
function isNeutral(parsed: Parsed): boolean {
  if (parsed.kind === 'length') return parsed.px === 0;
  if (parsed.kind === 'time') return parsed.ms === 0;
  if (parsed.kind === 'number') return parsed.n === 0;
  return false;
}

// ---- the check --------------------------------------------------------------------------------------

export function validateUsage(args: {
  code: string;
  language: 'css' | 'tsx' | 'auto';
  theme: Theme;
}) {
  const prefix = bundle.config.tokenPrefix;
  const language = args.language !== 'auto' ? args.language : detectLanguage(args.code);
  const { declarations, partial } =
    language === 'tsx' ? tsxDeclarations(args.code) : cssDeclarations(args.code);
  const at = locator(args.code);
  const findings: Finding[] = [];

  const add = (
    d: Declaration,
    offset: number,
    found: string,
    rule: Rule,
    severity: Severity,
    suggest: Suggestion[],
  ) => {
    findings.push({ ...at(offset), property: d.property, found, rule, severity, suggest });
  };

  for (const d of declarations) {
    const prop = d.cssProperty;

    // A shadow or a font family is matched whole, and only flagged when a token holds it exactly.
    if (prop === 'box-shadow' || prop === 'font-family') {
      const category: Category = prop === 'box-shadow' ? 'shadow' : 'font-family';
      if (!/var\(/.test(d.value)) {
        const exact = tokens.filter(
          (t) => t.category === category && holdsValue(t, normalizeText(d.value)),
        );
        if (exact.length)
          add(
            d,
            d.offset,
            d.value,
            'hardcoded-value',
            'error',
            exact.slice(0, EXACT).map((t) => suggestion(t, true)),
          );
        continue;
      }
    }

    for (const piece of pieces(d.value)) {
      const offset = d.offset + piece.at;
      if (piece.kind === 'var') {
        const name = /var\(\s*(--[A-Za-z0-9_-]+)/.exec(piece.text)?.[1];
        if (!name) continue;
        if (!name.startsWith(`--${prefix}-`)) {
          add(d, offset, piece.text, 'unprefixed-reference', 'warning', []);
          continue;
        }
        if (tokenByCssVar(name)) continue;
        add(
          d,
          offset,
          piece.text,
          'unknown-token',
          'error',
          nearestByName(name).map((t) => suggestion(t, false)),
        );
        continue;
      }

      const text = piece.text;
      // React prints a bare number as px on every property not in its unitless list.
      const parsed = parseValue(d.reactPx ? `${text}px` : text);
      if (!parsed || isNeutral(parsed)) continue;
      const categories = categoriesFor(prop, parsed.kind);
      if (!categories) continue;

      const pool = tokens.filter((t) => categories.includes(t.category as Category));
      const exact = semanticFirst(pool.filter((t) => holdsValue(t, parsed, args.theme)));
      // A length matched against size, then panel-width: the first category that holds it wins.
      const firstCategory = categories.find((c) => exact.some((t) => t.category === c));
      const hits = firstCategory ? exact.filter((t) => t.category === firstCategory) : [];
      if (hits.length) {
        add(
          d,
          offset,
          text,
          'hardcoded-value',
          'error',
          hits.slice(0, EXACT).map((t) => suggestion(t, true)),
        );
      } else {
        const near = nearest(pool, parsed, args.theme, NEAREST);
        add(
          d,
          offset,
          text,
          'off-scale',
          'warning',
          near.map((t) => suggestion(t, false)),
        );
      }
    }
  }

  findings.sort((a, b) => a.line - b.line || a.column - b.column);
  const result: Record<string, unknown> = {
    ok: !findings.some((f) => f.severity === 'error'),
    language,
    checked: declarations.length,
    findings,
  };
  if (partial) result.partial = true;
  if (!declarations.length && args.code.trim())
    result.hint =
      language === 'tsx'
        ? 'Nothing was checked: read as TSX, the code has no literal value in a style={{ … }} ' +
          'object. If it is a stylesheet, call validate_usage again with language: "css".'
        : 'Nothing was checked: read as CSS, the code has no property: value declaration. If it ' +
          'is TSX, call validate_usage again with language: "tsx".';
  return result;
}

/**
 * TSX or CSS, for `language: "auto"`. Comments are blanked first, so a comment that mentions
 * `export` or `=>` does not decide it, and `@import` is a CSS at-rule, not a JS import.
 */
function detectLanguage(code: string): 'tsx' | 'css' {
  const text = stripComments(code).text.replace(/(^|[\s;{}])\/\/[^\n]*/g, '$1');
  return /\bstyle\s*=\s*\{\s*\{|(?<![@\w$])(?:import|export)\s|<[A-Za-z][\w.]*[\s/>]|=>/.test(text)
    ? 'tsx'
    : 'css';
}

/**
 * Tokens near a custom property that names none: within the category its name starts with, by the
 * numeric step when the rest is a number (`--ds-spacing-15` -> spacing.16, spacing.12), otherwise
 * by name.
 */
function nearestByName(name: string): Token[] {
  const path = name.slice(bundle.config.tokenPrefix.length + 3); // `--ds-` off
  const category = [...new Set(tokens.map((t) => t.category))]
    .sort((a, b) => b.length - a.length || byCodePoint(a, b))
    .find((c) => path === c || path.startsWith(`${c}-`));
  const pool = category ? tokens.filter((t) => t.category === category) : tokens;
  const rest = category ? path.slice(category.length + 1) : path;
  const step = Number(rest);
  if (rest !== '' && Number.isFinite(step)) {
    const numbered = pool
      .map((t) => ({ t, n: Number(t.path.split('.').at(-1)) }))
      .filter((x) => Number.isFinite(x.n));
    if (numbered.length)
      return numbered
        .sort((a, b) => Math.abs(a.n - step) - Math.abs(b.n - step) || a.n - b.n)
        .slice(0, NEAREST)
        .map((x) => x.t);
  }
  const names = closest(
    name,
    pool.map((t) => cssVar(t.path)),
    NEAREST,
  );
  return names.map((n) => tokenByCssVar(n)!).filter(Boolean);
}
