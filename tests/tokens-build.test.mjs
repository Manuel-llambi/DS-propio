import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { mkdtempSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { buildTokensCss, TokenBuildError } from '../packages/tokens/scripts/build.mjs';

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SCRIPT = join(REPO_ROOT, 'packages/tokens/scripts/build.mjs');

// A prefix other than the repo's own, so a hard-coded prefix in the build cannot pass.
const PREFIXES = { tokenPrefix: 'acme', dataPrefix: 'acmex' };

const srgb = (hex, alpha) => ({
  colorSpace: 'srgb',
  components: [0, 2, 4].map((i) => parseInt(hex.slice(1 + i, 3 + i), 16) / 255),
  ...(alpha === undefined ? {} : { alpha }),
  hex,
});

let dir;
beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'tokens-build-'));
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
  spacing: { $type: 'dimension', 16: { $value: { value: 16, unit: 'px' } } },
};
const theme = (bg) => ({
  color: { $type: 'color', bg: { page: { $value: bg }, scrim: { $value: srgb('#181a1c', 0.5) } } },
});

const build = (resolverPath) => buildTokensCss({ resolverPath, ...PREFIXES });

/** Every problem the build reported, or [] if it succeeded. */
function problemsOf(resolverPath) {
  try {
    build(resolverPath);
    return [];
  } catch (error) {
    if (!(error instanceof TokenBuildError)) throw error;
    return error.problems;
  }
}

describe('tokens build', () => {
  it('emits a reference as var(), never as the literal it resolves to', () => {
    const { css } = build(
      fixture({ base: BASE, light: theme('{color.blue.700}'), dark: theme('{color.ink}') }),
    );
    expect(css).toContain('--acme-color-bg-page: var(--acme-color-blue-700);');
    expect(css).toContain('--acme-color-bg-page: var(--acme-color-ink);');
    expect(css).toContain('--acme-color-blue-700: #38618c;');
    expect(css).toContain('--acme-spacing-16: 16px;');
  });

  it('emits a colour with alpha as rgb(r g b / a)', () => {
    const { css } = build(
      fixture({ base: BASE, light: theme('{color.ink}'), dark: theme('{color.ink}') }),
    );
    expect(css).toContain('--acme-color-bg-scrim: rgb(24 26 28 / 0.5);');
  });

  it('declares the default theme on :root and each theme on its data attribute, default first', () => {
    const { css } = build(
      fixture({ base: BASE, light: theme('{color.blue.700}'), dark: theme('{color.ink}') }),
    );
    const light = css.indexOf(":root,\n[data-acmex-theme='light'] {");
    const dark = css.indexOf("[data-acmex-theme='dark'] {");
    expect(light).toBeGreaterThan(-1);
    expect(dark).toBeGreaterThan(-1);
    // Same specificity as :root, so the non-default block must come later to win on the root.
    expect(dark).toBeGreaterThan(light);
    // Base tokens are on a plain :root block and not repeated per theme.
    expect(css.match(/--acme-spacing-16:/g)).toHaveLength(1);
  });

  it('fails, naming the token, on a reference to a path that does not exist in one theme', () => {
    const problems = problemsOf(
      fixture({ base: BASE, light: theme('{color.blue.700}'), dark: theme('{color.blue.800}') }),
    );
    expect(problems).toEqual([
      expect.stringContaining('theme/dark: color.bg.page references {color.blue.800}'),
    ]);
  });

  it('exits non-zero from the command line on a dangling reference, and writes nothing', () => {
    const resolverPath = fixture({
      base: BASE,
      light: theme('{color.nope}'),
      dark: theme('{color.ink}'),
    });
    const config = join(dir, 'config.json');
    const out = join(dir, 'out', 'tokens.css');
    writeFileSync(config, JSON.stringify(PREFIXES));
    const result = spawnSync(
      process.execPath,
      [SCRIPT, '--resolver', resolverPath, '--config', config, '--out', out],
      { encoding: 'utf8' },
    );
    expect(result.status).toBe(1);
    expect(result.stderr).toContain('{color.nope}');
    expect(() => readFileSync(out)).toThrow();
  });

  it('fails on a cycle, a missing $type, an unprintable value, and themes with different paths', () => {
    const base = {
      ...BASE,
      loop: { $type: 'color', a: { $value: '{loop.b}' }, b: { $value: '{loop.a}' } },
      untyped: { $value: 4 },
      odd: { $type: 'dimension', $value: { value: 1, unit: 'furlong' } },
    };
    const dark = { color: { $type: 'color', bg: { page: { $value: '{color.ink}' } } } };
    const problems = problemsOf(fixture({ base, light: theme('{color.ink}'), dark })).join('\n');
    expect(problems).toContain('reference cycle');
    expect(problems).toContain('theme/light: declares color.bg.scrim, missing in dark');
    // Type and value problems are reported once the reference graph is sound.
    const typed = problemsOf(
      fixture({
        base: { ...BASE, untyped: base.untyped, odd: base.odd },
        light: theme('{color.ink}'),
        dark: theme('{color.ink}'),
      }),
    ).join('\n');
    expect(typed).toContain('untyped has no $type');
    expect(typed).toContain('odd (dimension) has an unsupported value');
  });

  it('fails when two paths would print the same property name', () => {
    const base = {
      ...BASE,
      'font-family': { $type: 'number', x: { $value: 1 } },
      font: { $type: 'number', 'family-x': { $value: 2 } },
    };
    const problems = problemsOf(
      fixture({ base, light: theme('{color.ink}'), dark: theme('{color.ink}') }),
    );
    expect(problems.join('\n')).toContain('--acme-font-family-x would be printed by both');
  });
});
