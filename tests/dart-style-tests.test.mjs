import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cellIds, generateAll, generateFor } from '../scripts/dart-style-tests.mjs';
import { DEFAULTS, buildTokensDart, pascal } from '../packages/tokens/scripts/build.mjs';

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
// Every brand-dependent name is derived from the config, so this test holds after `pnpm init-ds`.
const { name } = JSON.parse(readFileSync(join(REPO_ROOT, 'ds.config.json'), 'utf8'));
const P = pascal([name]);
const BUTTON_MANIFEST = join(
  REPO_ROOT,
  `packages/ui_dart/lib/src/button/${name}_button.contract.json`,
);
const { symbols } = buildTokensDart({ resolverPath: DEFAULTS.resolver, name });
const committed = () => JSON.parse(readFileSync(BUTTON_MANIFEST, 'utf8'));

let dir;
beforeAll(() => {
  // mkdtemp creates this dedicated test directory under the OS temp root.
  dir = mkdtempSync(join(tmpdir(), 'ds-dart-style-tests-'));
});
afterAll(() => rmSync(dir, { recursive: true, force: true }));

/** Generate from a variant of the committed Button manifest; returns the problems, or []. */
function problemsWith(edit) {
  const manifest = committed();
  edit(manifest);
  const file = join(dir, 'variant.contract.json');
  writeFileSync(file, JSON.stringify(manifest));
  try {
    generateFor(file, { name, symbols });
    return [];
  } catch (error) {
    if (!error.problems) throw error;
    return error.problems;
  }
}

describe('cell identities', () => {
  it('name part, slot and conditions, with sorted keys', () => {
    expect(
      cellIds([
        { part: 'root', when: {}, order: 0 },
        { part: 'root', slot: 'icon', when: { size: 'lg' }, order: 1 },
        {
          part: 'root',
          when: {
            variant: 'primary',
            state: ['hover'],
            exceptState: ['disabled'],
            pointerOnly: true,
          },
          order: 2,
        },
      ]),
    ).toEqual([
      'root',
      'root>icon[size=lg]',
      'root[exceptState=disabled,pointerOnly,state=hover,variant=primary]',
    ]);
  });

  it('tell two cells with the same selector apart by their order', () => {
    const cell = (order) => ({ part: 'root', when: { size: 'sm' }, order });
    expect(cellIds([cell(1), cell(4)])).toEqual(['root[size=sm]@1', 'root[size=sm]@4']);
  });
});

describe('the manifest sorts every cell (ADR 0015, the quiet failure)', () => {
  it('accepts the committed Button manifest', () => {
    expect(problemsWith(() => {})).toEqual([]);
  });

  it('fails a cell that is neither implemented nor notApplicable', () => {
    const problems = problemsWith((m) => delete m.implemented['root[state=disabled]']);
    expect(problems.join('\n')).toContain(
      'cell root[state=disabled] is neither implemented nor notApplicable',
    );
  });

  it('fails a cell the contract no longer has', () => {
    const problems = problemsWith((m) => (m.notApplicable['root[size=xl]'] = 'gone'));
    expect(problems.join('\n')).toContain('cell root[size=xl] is not in');
  });

  it('fails a cell listed twice, and a notApplicable cell without a reason', () => {
    const twice = problemsWith((m) => (m.notApplicable.root = 'both'));
    expect(twice.join('\n')).toContain('cell root is both implemented and notApplicable');
    const reasonless = problemsWith((m) => {
      delete m.implemented.root;
      m.notApplicable.root = ' ';
    });
    expect(reasonless.join('\n')).toContain('notApplicable root needs a written reason');
  });

  it('fails a property marked notApplicable that the cell does not set', () => {
    const problems = problemsWith(
      (m) => (m.implemented.root = { notApplicable: { gap: 'not a root property' } }),
    );
    expect(problems.join('\n')).toContain('root: gap is not a property of the cell');
  });
});

describe('the generated tests', () => {
  const text = () => generateFor(BUTTON_MANIFEST, { name, symbols }).text;

  it('are deterministic and match what is committed', () => {
    expect(text()).toBe(text());
    for (const f of generateAll()) expect(readFileSync(f.path, 'utf8')).toBe(f.text);
  });

  it('assert a property only where the cell wins the cascade', () => {
    const root = text().split("testWidgets('root[size=sm]'")[0];
    // `border: 0` on the root loses to the outline variant's border width.
    const outline = root
      .split(`variant: ${P}ButtonVariant.outline,`)[1]
      .split('await h.dispose();')[0];
    expect(outline).not.toContain("h.read('borderWidth')");
    const primary = root
      .split(`variant: ${P}ButtonVariant.primary,`)[1]
      .split('await h.dispose();')[0];
    expect(primary).toContain("expect(h.read('borderWidth'), styleValue(0.0));");
  });

  it('read colour roles from each theme and other tokens as constants', () => {
    const t = text();
    expect(t).toContain("expect(h.read('backgroundColor'), styleValue(colors.brandHover));");
    expect(t).toContain(`expect(h.read('height'), styleValue(${P}Size.s36));`);
    expect(t).toContain('for (final colors in themes) {');
  });

  it('check that a state in exceptState switches the cell off', () => {
    const hover = text().split(
      "'root[exceptState=disabled,pointerOnly,state=hover,variant=primary]'",
    )[1];
    const disabledHover = hover
      .split("states: const {'disabled', 'hover'},")[1]
      .split('dispose')[0];
    expect(disabledHover).toContain('styleValue(colors.brandDefault)');
  });
});
