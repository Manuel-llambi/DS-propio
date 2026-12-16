/**
 * Tokens, as packages/tokens/tokens/ declares them and the resolver prints them: each with its CSS
 * custom property, its Figma variable and, for semantic colour, its alias and value per theme.
 */
import { bundle, FIGMA_TOKENS_MAP, type Token } from './bundle.js';
import { byCodePoint, echo, ToolInputError } from './errors.js';
import { cssUse, cssVar } from './naming.js';
import { normalizeText, parseValue, sameValue, valueDistance, type Parsed } from './values.js';

export const CATEGORIES = [
  'color',
  'spacing',
  'size',
  'radius',
  'border-width',
  'font-family',
  'font-size',
  'font-weight',
  'line-height',
  'opacity',
  'shadow',
  'duration',
  'z-index',
  'breakpoint',
  'panel-width',
] as const;
export type Category = (typeof CATEGORIES)[number];

export const THEMES = ['light', 'dark'] as const;
export type Theme = (typeof THEMES)[number];

export const tokens: Token[] = bundle.tokens.list;
const byPath = new Map(tokens.map((t) => [t.path, t]));

export function tokenByPath(path: string): Token | undefined {
  return byPath.get(path);
}

/** The path a custom property names, if a token carries it: `--ds-spacing-16` -> `spacing.16`. */
const byCssVar = new Map(tokens.map((t) => [cssVar(t.path), t]));
export function tokenByCssVar(name: string): Token | undefined {
  return byCssVar.get(name);
}

/** A token's printed value under a theme; tokens outside the theme modifier ignore it. */
export function valueIn(token: Token, theme: string): string | undefined {
  return token.value ?? token.themes?.[theme]?.value;
}

/** Every value a token can take: one, or one per theme (only `theme` when it is given). */
function valuesOf(token: Token, theme?: string): string[] {
  if (token.value !== undefined) return [token.value];
  const themes = token.themes ?? {};
  return theme
    ? themes[theme]
      ? [themes[theme].value]
      : []
    : Object.values(themes).map((t) => t.value);
}

/** Semantic first (ADR 0008), then everything else, each in bundle order. */
function semanticFirst(list: Token[]): Token[] {
  return [
    ...list.filter((t) => t.tier === 'semantic'),
    ...list.filter((t) => t.tier !== 'semantic'),
  ];
}

/** A token as search_tokens and validate_usage print it. */
export function present(token: Token, theme?: string) {
  const out: Record<string, unknown> = {
    path: token.path,
    category: token.category,
    tier: token.tier,
    cssVar: cssVar(token.path),
    use: cssUse(token.path),
  };
  if (token.themes) {
    const themes = Object.keys(token.themes)
      .filter((t) => !theme || t === theme)
      .sort((a, b) =>
        a === bundle.tokens.defaultTheme
          ? -1
          : b === bundle.tokens.defaultTheme
            ? 1
            : byCodePoint(a, b),
      );
    out.themes = Object.fromEntries(themes.map((t) => [t, token.themes![t]]));
  } else out.value = token.value ?? null;
  out.figmaVariable = bundle.figma.variables[token.path] ?? null;
  out.description = token.description;
  return out;
}

/** Whether a token holds this value (under `theme`, or under any theme when none is given). */
export function holdsValue(token: Token, query: Parsed | string, theme?: string): boolean {
  return valuesOf(token, theme).some((v) => {
    if (typeof query === 'string') return normalizeText(v) === normalizeText(query);
    const parsed = parseValue(v);
    return parsed !== null && sameValue(parsed, query);
  });
}

/** The `n` tokens nearest a value, by distance; never an exact match. */
export function nearest(candidates: Token[], query: Parsed, theme: string | undefined, n: number) {
  return candidates
    .map((token) => {
      const d = Math.min(
        ...valuesOf(token, theme).map((v) => {
          const parsed = parseValue(v);
          return parsed ? valueDistance(parsed, query) : Infinity;
        }),
      );
      return { token, d };
    })
    .filter((x) => Number.isFinite(x.d))
    .sort((a, b) => a.d - b.d || byCodePoint(a.token.path, b.token.path))
    .slice(0, n)
    .map((x) => x.token);
}

/** Sources of a list of tokens, plus the Figma map when a variable was named. */
function sourcesOf(list: Token[]): string[] {
  const out = new Set<string>();
  for (const t of list) for (const s of t.source) out.add(s);
  if (list.some((t) => bundle.figma.variables[t.path])) out.add(FIGMA_TOKENS_MAP);
  return [...out];
}

const KIND_CATEGORIES: Record<Parsed['kind'], Category[]> = {
  color: ['color'],
  length: [
    'spacing',
    'size',
    'radius',
    'border-width',
    'font-size',
    'line-height',
    'breakpoint',
    'panel-width',
  ],
  time: ['duration'],
  number: ['font-weight', 'opacity', 'z-index'],
};

export function searchTokens(args: {
  query: string;
  category?: Category;
  tier?: 'semantic' | 'primitive';
  theme?: Theme;
  limit: number;
}) {
  const query = args.query.trim();
  if (!query)
    throw new ToolInputError(
      'query is empty. Pass part of a token path (brand, spacing) or a value (#ff8a2b, 16px).',
    );
  let pool = tokens;
  if (args.category) pool = pool.filter((t) => t.category === args.category);
  if (args.tier) pool = pool.filter((t) => t.tier === args.tier);

  const parsed = parseValue(query);
  const lower = query.toLowerCase();
  const byValue = parsed ? pool.filter((t) => holdsValue(t, parsed, args.theme)) : [];
  const byText = pool.filter(
    (t) =>
      !byValue.includes(t) &&
      (t.path.toLowerCase().includes(lower) ||
        cssVar(t.path).includes(lower) ||
        (!parsed &&
          valuesOf(t, args.theme).some((v) => normalizeText(v) === normalizeText(query)))),
  );
  const matched = [...semanticFirst(byValue), ...semanticFirst(byText)];
  const shown = matched.slice(0, args.limit);

  const result: Record<string, unknown> = {
    count: shown.length,
    tokens: shown.map((t) => present(t, args.theme)),
  };
  if (matched.length > shown.length)
    result.hint = `${matched.length} tokens match; raise limit to see the other ${matched.length - shown.length}.`;

  if (!matched.length) {
    if (parsed) {
      const kindPool = args.category
        ? pool
        : pool.filter((t) => KIND_CATEGORIES[parsed.kind].includes(t.category as Category));
      const near = nearest(kindPool, parsed, args.theme, Math.min(args.limit, 5));
      result.nearest = near.map((t) => ({ ...present(t, args.theme), exact: false }));
      result.hint =
        `No token holds ${echo(query)}${args.category ? ` in ${args.category}` : ''}. ` +
        'The nearest tokens are listed under nearest; none of them is a match.';
      result.source = sourcesOf(near);
      return result;
    }
    result.hint = `No token path contains "${echo(query)}". Search a shorter part of the path (brand, spacing), or a value (#ff8a2b, 16px).`;
  }
  result.source = sourcesOf(shown);
  return result;
}
