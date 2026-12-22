import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { mkdtempSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import {
  buildTokensCss,
  buildTokensDart,
  TokenBuildError,
} from '../packages/tokens/scripts/build.mjs';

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
// A name other than the repo's own, so a hard-coded package name or class prefix cannot pass.
const buildDart = (resolverPath) => buildTokensDart({ resolverPath, name: 'acme' });
const dartOf = (resolverPath) => buildDart(resolverPath).files['lib/src/tokens.g.dart'];

/** Every problem the Dart build reported, or [] if it succeeded. */
function dartProblemsOf(resolverPath) {
  try {
    buildDart(resolverPath);
    return [];
  } catch (error) {
    if (!(error instanceof TokenBuildError)) throw error;
    return error.problems;
  }
}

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

describe('tokens build — CSS output', () => {
  it('prints the fixture exactly as before the Dart output existed', () => {
    const { css } = build(
      fixture({ base: BASE, light: theme('{color.blue.700}'), dark: theme('{color.ink}') }),
    );
    expect(css).toBe(
      [
        '/*',
        ' * Generated by packages/tokens/scripts/build.mjs from tokens/tokens.resolver.json.',
        ' * Do not edit: change the token sources and run `pnpm build`.',
        ' */',
        '',
        ':root {',
        '  --acme-color-blue-700: #38618c;',
        '  --acme-color-ink: #181a1c;',
        '  --acme-spacing-16: 16px;',
        '}',
        '',
        ':root,',
        "[data-acmex-theme='light'] {",
        '  --acme-color-bg-page: var(--acme-color-blue-700);',
        '  --acme-color-bg-scrim: rgb(24 26 28 / 0.5);',
        '}',
        '',
        "[data-acmex-theme='dark'] {",
        '  --acme-color-bg-page: var(--acme-color-ink);',
        '  --acme-color-bg-scrim: rgb(24 26 28 / 0.5);',
        '}',
        '',
      ].join('\n'),
    );
  });
});

describe('tokens build — Dart output (ADR 0013)', () => {
  const RICH = {
    ...BASE,
    opacity: { $type: 'number', 50: { $value: 0.5 } },
    'font-weight': { $type: 'fontWeight', 600: { $value: 600 } },
    'font-family': { $type: 'fontFamily', sans: { $value: ["O'Font", 'sans-serif'] } },
    duration: { $type: 'duration', fast: { $value: { value: 0.15, unit: 's' } } },
    'z-index': { $type: 'number', 'pop-over': { $value: 1000 } },
    shadow: {
      $type: 'shadow',
      sm: {
        $value: [
          {
            color: '{color.ink}',
            offsetX: { value: 0, unit: 'px' },
            offsetY: { value: 1, unit: 'px' },
            blur: { value: 2, unit: 'px' },
            spread: { value: -1, unit: 'px' },
          },
        ],
      },
    },
  };
  const rich = () =>
    fixture({ base: RICH, light: theme('{color.blue.700}'), dark: theme('{color.ink}') });

  it('maps each DTCG type to its Dart type, one public class per collection', () => {
    const dart = dartOf(rich());
    expect(dart).toContain('abstract final class AcmeSpacing {');
    expect(dart).toContain('  static const double s16 = 16.0;');
    expect(dart).toContain('  static const double o50 = 0.5;');
    expect(dart).toContain('  static const FontWeight f600 = FontWeight.w600;');
    // The first family only, escaped for a Dart string.
    expect(dart).toContain("  static const String sans = 'O\\'Font';");
    expect(dart).toContain('  static const Duration fast = Duration(milliseconds: 150);');
    expect(dart).toContain('abstract final class AcmeZIndex {');
    expect(dart).toContain('  static const double popOver = 1000.0;');
    expect(dart).toContain(
      'BoxShadow(color: _AcmePrimitives.ink, offset: Offset(0.0, 1.0), blurRadius: 2.0, spreadRadius: -1.0)',
    );
  });

  it('keeps primitives private and points every role at its primitive, not at a literal', () => {
    const dart = dartOf(rich());
    expect(dart).toContain('abstract final class _AcmePrimitives {');
    expect(dart).not.toMatch(/class AcmePrimitives/);
    expect(dart).toContain('  static const Color blue700 = Color(0xFF38618C);');
    expect(dart).toContain('    bgPage: _AcmePrimitives.blue700,');
    expect(dart).toContain('    bgPage: _AcmePrimitives.ink,');
    // A raw role has no primitive to point at; its alpha becomes the top byte.
    expect(dart).toContain('    bgScrim: Color(0x80181A1C),');
  });

  it('emits one ThemeExtension with an instance per theme context, the default as fallback', () => {
    const dart = dartOf(rich());
    expect(dart).toContain('class AcmeColors extends ThemeExtension<AcmeColors> {');
    expect(dart).toContain('  static const AcmeColors fallback = light;');
    expect(dart).toContain('  AcmeColors copyWith({');
    expect(dart).toContain('  AcmeColors lerp(AcmeColors? other, double t) {');
    const fieldsOf = (context) => {
      const block = new RegExp(
        `static const AcmeColors ${context} = AcmeColors\\(\\n([\\s\\S]*?)\\n  \\);`,
      ).exec(dart)[1];
      return [...block.matchAll(/^ {4}(\w+):/gm)].map((m) => m[1]);
    };
    expect(fieldsOf('light')).toEqual(['bgPage', 'bgScrim']);
    expect(fieldsOf('dark')).toEqual(fieldsOf('light'));
  });

  it('fails when two paths would produce the same Dart identifier, or a reserved word', () => {
    const base = {
      ...BASE,
      spacing: {
        $type: 'dimension',
        'x-y': { $value: { value: 1, unit: 'px' } },
        x_y: { $value: { value: 2, unit: 'px' } },
      },
      'z-index': { $type: 'number', default: { $value: 0 } },
    };
    const problems = dartProblemsOf(
      fixture({ base, light: theme('{color.ink}'), dark: theme('{color.ink}') }),
    ).join('\n');
    expect(problems).toContain('spacing.x-y and spacing.x_y would both be named "xY"');
    expect(problems).toContain('z-index.default gives "default", which is a reserved name');
  });

  it('fails on a shadow layer Flutter cannot express, rather than dropping it', () => {
    const base = {
      ...BASE,
      shadow: {
        $type: 'shadow',
        inner: {
          $value: {
            color: '{color.ink}',
            offsetX: { value: 0, unit: 'px' },
            offsetY: { value: 1, unit: 'px' },
            blur: { value: 2, unit: 'px' },
            spread: { value: 0, unit: 'px' },
            inset: true,
          },
        },
      },
    };
    const resolverPath = fixture({ base, light: theme('{color.ink}'), dark: theme('{color.ink}') });
    // The stylesheet can print it; the Dart package cannot, so the build as a whole fails.
    expect(() => build(resolverPath)).not.toThrow();
    expect(dartProblemsOf(resolverPath).join('\n')).toContain(
      'shadow.inner (shadow) has an unsupported value',
    );
  });

  it('fails on everything the CSS build fails on', () => {
    const problems = dartProblemsOf(
      fixture({ base: BASE, light: theme('{color.blue.700}'), dark: theme('{color.blue.800}') }),
    );
    expect(problems).toEqual([
      expect.stringContaining('theme/dark: color.bg.page references {color.blue.800}'),
    ]);
  });

  it('is deterministic: two runs are identical, LF only, with nothing machine-specific', () => {
    const resolverPath = rich();
    const a = buildDart(resolverPath).files;
    const b = buildDart(resolverPath).files;
    expect(a).toEqual(b);
    expect(Object.keys(a)).toEqual(['lib/acme_tokens.dart', 'lib/src/tokens.g.dart']);
    for (const text of Object.values(a)) {
      expect(text).not.toContain('\r');
      expect(text).not.toContain(dir);
      expect(text.startsWith('// GENERATED by packages/tokens/scripts/build.mjs')).toBe(true);
    }
  });

  it('writes both outputs from the command line, and --check fails when the Dart is stale', () => {
    const resolverPath = rich();
    const config = join(dir, 'config.json');
    const out = join(dir, 'out', 'tokens.css');
    const dartOut = join(dir, 'dart');
    writeFileSync(config, JSON.stringify({ name: 'acme', ...PREFIXES }));
    const run = (...extra) =>
      spawnSync(
        process.execPath,
        [
          SCRIPT,
          '--resolver',
          resolverPath,
          '--config',
          config,
          '--out',
          out,
          '--dartOut',
          dartOut,
          ...extra,
        ],
        { encoding: 'utf8' },
      );
    expect(run().status).toBe(0);
    expect(readFileSync(out, 'utf8')).toContain('--acme-spacing-16: 16px;');
    const generated = join(dartOut, 'lib/src/tokens.g.dart');
    expect(readFileSync(generated, 'utf8')).toBe(dartOf(resolverPath));
    writeFileSync(join(dartOut, 'pubspec.yaml'), 'name: acme_tokens\n');
    expect(run('--check').status).toBe(0);
    writeFileSync(generated, readFileSync(generated, 'utf8') + '// edited\n');
    const stale = run('--check');
    expect(stale.status).toBe(1);
    expect(stale.stderr).toContain('lib/src/tokens.g.dart differs from the build');
  });
});

describe('tokens build — typography roles (ADR 0021)', () => {
  const TYPE_BASE = {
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
  const withRole = (value, base = TYPE_BASE) =>
    fixture({
      base: { ...base, typography: { $type: 'typography', body: { md: { $value: value } } } },
      light: theme('{color.ink}'),
      dark: theme('{color.ink}'),
    });

  it('prints a role as four properties, each a var() of its primitive, and no font shorthand', () => {
    const { css } = build(withRole(ROLE));
    const lines = css.split('\n').filter((l) => l.includes('-typography-'));
    expect(lines).toEqual([
      '  --acme-typography-body-md-font-family: var(--acme-font-family-sans);',
      '  --acme-typography-body-md-font-size: var(--acme-font-size-14);',
      '  --acme-typography-body-md-line-height: var(--acme-line-height-20);',
      '  --acme-typography-body-md-font-weight: var(--acme-font-weight-400);',
    ]);
    expect(css).not.toContain('--acme-typography-body-md:');
  });

  it('prints a role as a const TextStyle of the primitive constants, height as a ratio', () => {
    const dart = dartOf(withRole(ROLE));
    expect(dart).toContain('abstract final class AcmeTypography {');
    expect(dart).toContain(
      [
        '  static const TextStyle bodyMd = TextStyle(',
        '    fontFamily: AcmeFontFamily.sans,',
        '    fontSize: AcmeFontSize.f14,',
        '    height: AcmeLineHeight.l20 / AcmeFontSize.f14,',
        '    fontWeight: AcmeFontWeight.f400,',
        '  );',
      ].join('\n'),
    );
  });

  it('fails both builds on a literal field, a missing field and an extra field', () => {
    const { fontWeight, ...missing } = ROLE;
    expect(fontWeight).toBeDefined();
    for (const [value, problem] of [
      [{ ...ROLE, fontWeight: 400 }, 'typography fontWeight must be an alias of a primitive'],
      [missing, 'typography is missing fontWeight'],
      [{ ...ROLE, color: '{color.ink}' }, 'remove color'],
    ]) {
      const resolverPath = withRole(value);
      expect(problemsOf(resolverPath)).toEqual([expect.stringContaining(problem)]);
      expect(dartProblemsOf(resolverPath)).toEqual([expect.stringContaining(problem)]);
    }
  });

  it('exits non-zero from the command line on a literal field, and writes nothing', () => {
    const resolverPath = withRole({ ...ROLE, fontSize: { value: 14, unit: 'px' } });
    const config = join(dir, 'config.json');
    const out = join(dir, 'out', 'tokens.css');
    writeFileSync(config, JSON.stringify({ name: 'acme', ...PREFIXES }));
    const result = spawnSync(
      process.execPath,
      [SCRIPT, '--resolver', resolverPath, '--config', config, '--out', out],
      { encoding: 'utf8' },
    );
    expect(result.status).toBe(1);
    expect(result.stderr).toContain('typography fontSize must be an alias');
    expect(() => readFileSync(out)).toThrow();
  });

  it('fails the Dart build on a role Flutter cannot express, such as a rem font size', () => {
    const base = {
      ...TYPE_BASE,
      'font-size': { $type: 'dimension', 14: { $value: { value: 0.875, unit: 'rem' } } },
    };
    const resolverPath = withRole(ROLE, base);
    expect(() => build(resolverPath)).not.toThrow();
    expect(dartProblemsOf(resolverPath).join('\n')).toContain(
      'font-size.14 (dimension) has an unsupported value',
    );
  });

  it("fails when a role's property name is also another token's", () => {
    const base = {
      ...TYPE_BASE,
      'typography-body-md': { $type: 'number', 'font-size': { $value: 1 } },
    };
    const problems = problemsOf(withRole(ROLE, base));
    expect(problems.join('\n')).toContain(
      '--acme-typography-body-md-font-size would be printed by both',
    );
  });
});
