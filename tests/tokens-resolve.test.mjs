import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  REFERENCE,
  TokenBuildError,
  cssSerializers,
  printAll,
  resolveTokens,
  typeOf,
} from '../packages/tokens/scripts/resolve.mjs';

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const REPO_RESOLVER = join(REPO_ROOT, 'packages/tokens/tokens/tokens.resolver.json');

const srgb = (hex, alpha) => ({
  colorSpace: 'srgb',
  components: [0, 2, 4].map((i) => parseInt(hex.slice(1 + i, 3 + i), 16) / 255),
  ...(alpha === undefined ? {} : { alpha }),
  hex,
});

let dir;
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'tokens-resolve-'));
});
afterEach(() => {
  // mkdtemp creates this dedicated test directory under the OS temp root.
  rmSync(dir, { recursive: true, force: true });
});

/** Write a fixture: one base file and one file per theme context, light being the default. */
function fixture({ base, light, dark }) {
  const files = { 'base.tokens.json': base, 'light.tokens.json': light, 'dark.tokens.json': dark };
  for (const [name, tree] of Object.entries(files))
    writeFileSync(join(dir, name), JSON.stringify(tree));
  writeFileSync(
    join(dir, 'tokens.resolver.json'),
    JSON.stringify({
      version: '2025.10',
      sets: { base: { sources: [{ $ref: 'base.tokens.json' }] } },
      modifiers: {
        theme: {
          contexts: {
            light: [{ $ref: 'light.tokens.json' }],
            dark: [{ $ref: 'dark.tokens.json' }],
          },
          default: 'light',
        },
      },
      resolutionOrder: [{ $ref: '#/sets/base' }, { $ref: '#/modifiers/theme' }],
    }),
  );
  return join(dir, 'tokens.resolver.json');
}

const BASE = {
  color: {
    $type: 'color',
    blue: { 700: { $value: srgb('#38618c') } },
    ink: { $value: srgb('#181a1c') },
  },
};
/** A theme whose page colour is an alias of an alias: bg.page -> bg.base -> <primitive>. */
const theme = (primitive) => ({
  color: {
    $type: 'color',
    bg: { base: { $value: `{${primitive}}` }, page: { $value: '{color.bg.base}' } },
  },
});

/** The namespace of one theme, as `path -> token`. */
const nsOf = (resolved, label) => resolved.namespaces.find((n) => n.label === label).tokens;

/** Follow a token's whole-value alias to the token that holds a literal, listing every step. */
function chain(ns, key) {
  const steps = [key];
  let m;
  while ((m = REFERENCE.exec(ns.get(steps.at(-1)).value))) steps.push(m[1]);
  return steps;
}

/** Every problem resolveTokens reported, or [] if it succeeded. */
function problemsOf(resolverPath) {
  try {
    resolveTokens(resolverPath);
    return [];
  } catch (error) {
    if (!(error instanceof TokenBuildError)) throw error;
    return error.problems;
  }
}

const css = cssSerializers((value) => `var(${REFERENCE.exec(value)[1]})`);

describe('token resolver', () => {
  it('resolves a semantic alias chain to a different primitive per theme', () => {
    const resolved = resolveTokens(
      fixture({ base: BASE, light: theme('color.blue.700'), dark: theme('color.ink') }),
    );
    expect(resolved.namespaces.map((n) => n.label)).toEqual(['theme/dark', 'theme/light']);
    expect(resolved.blocks.find((b) => b.isDefault).context).toBe('light');

    const light = nsOf(resolved, 'theme/light');
    const dark = nsOf(resolved, 'theme/dark');
    expect(chain(light, 'color.bg.page')).toEqual([
      'color.bg.page',
      'color.bg.base',
      'color.blue.700',
    ]);
    expect(chain(dark, 'color.bg.page')).toEqual(['color.bg.page', 'color.bg.base', 'color.ink']);
    // The $type is inherited through the whole chain.
    expect(typeOf('color.bg.page', light)).toBe('color');
    // The primitive at the end prints as tokens.css prints it.
    expect(css.color(light.get('color.blue.700').value)).toBe('#38618c');
    expect(css.color(dark.get('color.ink').value)).toBe('#181a1c');
  });

  it('prints an alias as a reference and a literal as its CSS value', () => {
    const resolved = resolveTokens(
      fixture({ base: BASE, light: theme('color.blue.700'), dark: theme('color.ink') }),
    );
    const problems = [];
    const light = nsOf(resolved, 'theme/light');
    const printed = printAll(
      resolved.base,
      light,
      'sets',
      css,
      (value) => `ref ${value}`,
      problems,
    );
    expect(problems).toEqual([]);
    expect(printed).toEqual([
      ['color.blue.700', 'color', '#38618c'],
      ['color.ink', 'color', '#181a1c'],
    ]);
    const block = resolved.blocks.find((b) => b.context === 'light');
    expect(printAll(block.tokens, light, 'theme/light', css, (v) => `ref ${v}`, problems)).toEqual([
      ['color.bg.base', 'color', 'ref {color.blue.700}'],
      ['color.bg.page', 'color', 'ref {color.bg.base}'],
    ]);
  });

  it("resolves the repo's color.brand.default per theme", () => {
    const resolved = resolveTokens(REPO_RESOLVER);
    for (const [context, primitive, hex] of [
      ['light', 'color.primary.500', '#ff8a2b'],
      ['dark', 'color.primary.400', '#fea161'],
    ]) {
      const ns = nsOf(resolved, `theme/${context}`);
      expect(chain(ns, 'color.brand.default')).toEqual(['color.brand.default', primitive]);
      expect(css.color(ns.get(primitive).value)).toBe(hex);
    }
  });

  it('fails, naming the theme, on a reference to a path that does not exist', () => {
    const problems = problemsOf(
      fixture({ base: BASE, light: theme('color.blue.700'), dark: theme('color.nope') }),
    );
    expect(problems).toEqual([
      'theme/dark: color.bg.base references {color.nope}, which does not exist',
    ]);
  });

  it('fails on a reference cycle', () => {
    const loop = {
      color: {
        $type: 'color',
        bg: { base: { $value: '{color.bg.page}' }, page: { $value: '{color.bg.base}' } },
      },
    };
    const problems = problemsOf(fixture({ base: BASE, light: loop, dark: theme('color.ink') }));
    expect(problems).toEqual([
      'theme/light: reference cycle color.bg.base -> color.bg.page -> color.bg.base',
    ]);
    // typeOf stops on a cycle instead of recursing forever.
    expect(
      typeOf(
        'a',
        new Map([
          ['a', { value: '{b}' }],
          ['b', { value: '{a}' }],
        ]),
      ),
    ).toBe(undefined);
  });
});

describe('typography roles (ADR 0021)', () => {
  const PRIMITIVES = {
    ...BASE,
    'font-family': { $type: 'fontFamily', sans: { $value: ['Nunito', 'sans-serif'] } },
    'font-size': { $type: 'dimension', 14: { $value: { value: 14, unit: 'px' } } },
    'line-height': { $type: 'dimension', 20: { $value: { value: 20, unit: 'px' } } },
    'font-weight': { $type: 'fontWeight', 400: { $value: 400 } },
  };
  const ROLE = {
    fontFamily: '{font-family.sans}',
    fontSize: '{font-size.14}',
    lineHeight: '{line-height.20}',
    fontWeight: '{font-weight.400}',
  };
  const withRole = (value) =>
    fixture({
      base: { ...PRIMITIVES, typography: { $type: 'typography', body: { md: { $value: value } } } },
      light: theme('color.blue.700'),
      dark: theme('color.ink'),
    });

  it('prints one var() per field, in field order', () => {
    const resolved = resolveTokens(withRole(ROLE));
    expect(typeOf('typography.body.md', resolved.namespaces[0].tokens)).toBe('typography');
    expect(css.typography(resolved.base.get('typography.body.md').value)).toEqual([
      ['font-family', 'var(font-family.sans)'],
      ['font-size', 'var(font-size.14)'],
      ['line-height', 'var(line-height.20)'],
      ['font-weight', 'var(font-weight.400)'],
    ]);
  });

  it("resolves the repo's eight roles", () => {
    const resolved = resolveTokens(REPO_RESOLVER);
    const roles = [...resolved.base.keys()].filter((k) => k.startsWith('typography.')).sort();
    expect(roles).toEqual([
      'typography.body.md',
      'typography.body.sm',
      'typography.label.md',
      'typography.label.sm',
      'typography.title.lg',
      'typography.title.md',
      'typography.title.sm',
      'typography.title.xs',
    ]);
  });

  it('fails on a literal field', () => {
    expect(problemsOf(withRole({ ...ROLE, fontSize: { value: 14, unit: 'px' } }))).toEqual([
      'typography.body.md: typography fontSize must be an alias of a primitive, such as {font-size.<step>}, not {"value":14,"unit":"px"} (ADR 0021, rule 2)',
    ]);
  });

  it('fails on a missing field', () => {
    const { lineHeight, ...rest } = ROLE;
    expect(lineHeight).toBeDefined();
    expect(problemsOf(withRole(rest))).toEqual([
      'typography.body.md: typography is missing lineHeight',
    ]);
  });

  it('fails on an extra field, such as a colour', () => {
    expect(problemsOf(withRole({ ...ROLE, color: '{color.ink}' }))).toEqual([
      'typography.body.md: typography takes only fontFamily, fontSize, lineHeight, fontWeight; remove color (a role carries no colour or other field, ADR 0021)',
    ]);
  });

  it('fails on a field that aliases a token of the wrong type', () => {
    expect(problemsOf(withRole({ ...ROLE, fontWeight: '{font-size.14}' }))).toEqual([
      'typography.body.md: typography fontWeight references {font-size.14}, a dimension; it must be a fontWeight',
    ]);
  });

  it('fails on a role that aliases a whole role', () => {
    const resolverPath = fixture({
      base: {
        ...PRIMITIVES,
        typography: {
          $type: 'typography',
          body: { md: { $value: ROLE } },
          copy: { $value: '{typography.body.md}' },
        },
      },
      light: theme('color.blue.700'),
      dark: theme('color.ink'),
    });
    expect(problemsOf(resolverPath)).toEqual([
      'typography.copy: a typography role cannot alias another token; alias each field to a primitive (ADR 0021, rule 2)',
    ]);
  });
});
