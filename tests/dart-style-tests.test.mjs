import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cellIds, dartEnumValue, generateAll, generateFor } from '../scripts/dart-style-tests.mjs';
import { DEFAULTS, buildTokensDart, pascal } from '../packages/tokens/scripts/build.mjs';

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
// Every brand-dependent name is derived from the config, so this test holds after `pnpm init-ds`.
const { name } = JSON.parse(readFileSync(join(REPO_ROOT, 'ds.config.json'), 'utf8'));
const P = pascal([name]);
const BUTTON_MANIFEST = join(
  REPO_ROOT,
  `packages/ui_dart/lib/src/button/${name}_button.contract.json`,
);
const INPUT_MANIFEST = join(
  REPO_ROOT,
  `packages/ui_dart/lib/src/input/${name}_input.contract.json`,
);
const TEXT_AREA_MANIFEST = join(
  REPO_ROOT,
  `packages/ui_dart/lib/src/text_area/${name}_text_area.contract.json`,
);
const TOAST_MANIFEST = join(
  REPO_ROOT,
  `packages/ui_dart/lib/src/toast/${name}_toast.contract.json`,
);
const CHECKBOX_CHIP_MANIFEST = join(
  REPO_ROOT,
  `packages/ui_dart/lib/src/checkbox_chip/${name}_checkbox_chip.contract.json`,
);
const CHECKBOX_MANIFEST = join(
  REPO_ROOT,
  `packages/ui_dart/lib/src/checkbox/${name}_checkbox.contract.json`,
);
const CARD_MANIFEST = join(REPO_ROOT, `packages/ui_dart/lib/src/card/${name}_card.contract.json`);
const BADGE_MANIFEST = join(
  REPO_ROOT,
  `packages/ui_dart/lib/src/badge/${name}_badge.contract.json`,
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

  it('name the state of a child part as part:states, with ! for an excepted state', () => {
    expect(
      cellIds([
        { part: 'root', when: { childState: { part: 'input', state: ['invalid'] } }, order: 0 },
        {
          part: 'root',
          when: {
            state: ['hover'],
            exceptChildState: { part: 'input', state: ['disabled'] },
            pointerOnly: true,
          },
          order: 1,
        },
        { part: 'root', when: { childState: { exceptState: ['disabled'] } }, order: 2 },
      ]),
    ).toEqual([
      'root[childState=input:invalid]',
      'root[exceptChildState=input:disabled,pointerOnly,state=hover]',
      'root[childState=*:!disabled]',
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

describe('a widget whose cells read an ancestor part (Drawer)', () => {
  const DRAWER_MANIFEST = join(
    REPO_ROOT,
    `packages/ui_dart/lib/src/drawer/${name}_drawer.contract.json`,
  );
  const text = () => generateFor(DRAWER_MANIFEST, { name, symbols }).text;
  const testOf = (id) => text().split(`testWidgets('${id}'`)[1].split('testWidgets(')[0];

  it('drive a state of the ancestor part as a state of the widget', () => {
    const grabber = testOf('grabber[withinState=swipe-direction=down]');
    expect(grabber).toContain("states: const {'swipe-direction=down'},");
    expect(grabber).toContain("h.read('width', part: 'grabber')");
  });
});

describe('a widget whose cells read a child part (Input)', () => {
  const text = () => generateFor(INPUT_MANIFEST, { name, symbols }).text;
  const testOf = (id) => text().split(`testWidgets('${id}'`)[1].split('testWidgets(')[0];

  it('drive a state of the child part as a state of the widget', () => {
    expect(testOf('root[childState=input:invalid]')).toContain("states: const {'invalid'},");
    const hover = testOf('root[exceptChildState=input:disabled,pointerOnly,state=hover]');
    // exceptChildState switches the cell off like exceptState: disabled keeps the rest border.
    const disabledHover = hover.split("states: const {'disabled', 'hover'},")[1];
    expect(disabledHover).toContain('styleValue(colors.borderDefault)');
  });

  it('name a part other than root in the read', () => {
    expect(testOf('icon')).toContain("h.read('color', part: 'icon')");
    expect(testOf('input>placeholder')).toContain(
      "h.read('color', part: 'input', slot: 'placeholder')",
    );
    expect(testOf('root')).not.toContain('part:');
  });

  it('read an inset ring as its shape, width and colour', () => {
    const focus = testOf('root[childState=input:focus-visible]');
    expect(focus).toContain("expect(h.read('boxShadow.shape'), styleValue('inset-ring'));");
    expect(focus).toContain(`expect(h.read('boxShadow.width'), styleValue(${P}BorderWidth.b1));`);
    expect(focus).toContain("expect(h.read('boxShadow.color'), styleValue(colors.borderFocus));");
  });

  it('read `none` as a border style only on a style property', () => {
    expect(testOf('input')).toContain('styleValue(BorderStyle.none)');
    const problems = (() => {
      const manifest = JSON.parse(readFileSync(INPUT_MANIFEST, 'utf8'));
      const style = join(dir, 'input', 'Input.style.json');
      const contract = JSON.parse(
        readFileSync(join(REPO_ROOT, 'packages/react/src/input/Input.style.json'), 'utf8'),
      );
      contract.cells[0].props.gap = { keyword: 'none' };
      mkdirSync(dirname(style), { recursive: true });
      writeFileSync(style, JSON.stringify(contract));
      copyFileSync(
        join(REPO_ROOT, 'packages/react/src/input/Input.props.json'),
        join(dir, 'input', 'Input.props.json'),
      );
      const file = join(dir, 'input.contract.json');
      writeFileSync(file, JSON.stringify(manifest));
      try {
        generateFor(file, { name, symbols, reactSrc: dir });
        return [];
      } catch (error) {
        return error.problems;
      }
    })();
    expect(problems.join('\n')).toContain('root: gap: {"keyword":"none"} has no Dart equivalent');
  });

  it('split an expectation wider than 80 columns, as dart format does', () => {
    expect(testOf('input')).toContain(
      [
        '      expect(',
        "        h.read('backgroundColor', part: 'input'),",
        '        styleValue(const Color(0x00000000)),',
        '      );',
      ].join('\n'),
    );
  });

  it('lay out the same whatever the brand, so a renamed file stays generated', () => {
    const other = 'longerbrandname';
    const otherSymbols = buildTokensDart({ resolverPath: DEFAULTS.resolver, name: other }).symbols;
    const rename = (t) =>
      t
        .replace(new RegExp(`(?<![A-Za-z0-9_])${name}_(?=[a-z])`, 'g'), `${other}_`)
        .replace(new RegExp(`(?<![A-Za-z0-9])${P}(?=[A-Z])`, 'g'), pascal([other]));
    for (const manifest of [BUTTON_MANIFEST, INPUT_MANIFEST, TEXT_AREA_MANIFEST, TOAST_MANIFEST]) {
      const mine = generateFor(manifest, { name, symbols }).text;
      const theirs = generateFor(manifest, { name: other, symbols: otherSymbols }).text;
      // The header names the manifest's path, which only `pnpm init-ds` moves; the rest must match.
      const body = (t) => t.split('\n').slice(2).join('\n');
      expect(body(theirs)).toBe(body(rename(mine)));
    }
  });
});

describe('a widget whose React module is kebab-case (TextArea)', () => {
  const file = () => generateFor(TEXT_AREA_MANIFEST, { name, symbols });

  it('write the test to the module folder in snake_case, as Dart names directories', () => {
    const path = file().path.split(String.fromCharCode(92)).join('/');
    expect(path).toMatch(
      new RegExp(`/packages/ui_dart/test/text_area/${name}_text_area_style_generated_test\\.dart$`),
    );
    expect(file().text).toContain(`import '${name}_text_area_style_harness.dart';`);
  });

  it('name its only part, which is not root, in every read', () => {
    const text = file().text;
    expect(text).toContain(
      `expect(h.read('minHeight', part: 'textarea'), styleValue(${P}Size.s80));`,
    );
    expect(text).not.toMatch(/h\.read\('[A-Za-z.]+'\)/);
  });
});

describe('a widget that mirrors one part of a compound module (Toast)', () => {
  const file = () => generateFor(TOAST_MANIFEST, { name, symbols });
  const testOf = (id) => file().text.split(`testWidgets('${id}'`)[1].split('testWidgets(')[0];
  const toastProblemsWith = (edit) => {
    const manifest = JSON.parse(readFileSync(TOAST_MANIFEST, 'utf8'));
    edit(manifest);
    const path = join(dir, 'toast.contract.json');
    writeFileSync(path, JSON.stringify(manifest));
    try {
      generateFor(path, { name, symbols });
      return [];
    } catch (error) {
      if (!error.problems) throw error;
      return error.problems;
    }
  };

  it('read the axes from the entry the manifest names in `props`', () => {
    expect(file().text).toContain(`appearance: ${P}ToastAppearance.card,`);
    const problems = toastProblemsWith((m) => delete m.props);
    expect(problems.join('\n')).toContain(
      'Toast is not in packages/react/src/toast/Toast.props.json',
    );
  });

  it('suffix an axis value that is a reserved word in Dart with the axis name', () => {
    expect(dartEnumValue('appearance', 'default')).toBe('defaultAppearance');
    expect(dartEnumValue('variant', 'primary')).toBe('primary');
    expect(file().text).toContain(`appearance: ${P}ToastAppearance.defaultAppearance,`);
    expect(file().text).not.toMatch(/Appearance\.default,/);
  });

  it('pass a state with a value to the harness as written', () => {
    expect(testOf('root>icon[state=type=success]')).toContain("states: const {'type=success'},");
  });

  it('skip a property marked notApplicable for one axis value, and check it for the others', () => {
    const root = testOf('root');
    const [byDefault, card] = root.split(`appearance: ${P}ToastAppearance.card,`);
    expect(byDefault).toContain("h.read('borderColor')");
    expect(card).not.toContain("h.read('borderColor')");
    expect(card).toContain("h.read('backgroundColor')");
  });

  it('fail a conditional property whose axis value does not exist', () => {
    const problems = toastProblemsWith((m) => {
      m.implemented.root.notApplicable['borderColor[appearance=huge]'] = 'A reason.';
    });
    expect(problems.join('\n')).toContain('appearance=huge is not a value of an axis');
  });
});

describe('a widget whose cells read a checked state (CheckboxChip)', () => {
  const text = () => generateFor(CHECKBOX_CHIP_MANIFEST, { name, symbols }).text;
  const testOf = (id) => text().split(`testWidgets('${id}'`)[1].split('testWidgets(')[0];

  it("drive Base UI's checked state, of the widget and of a child part", () => {
    expect(testOf('box[state=checked]')).toContain("states: const {'checked'},");
    expect(testOf('root[childState=box:checked]')).toContain("states: const {'checked'},");
  });

  it('assert the transparent border of the checked box as a colour with every channel 0', () => {
    expect(testOf('box[state=checked]')).toContain('styleValue(const Color(0x00000000))');
  });
});

describe('a widget with two axes, one read only with a value of the other (Card)', () => {
  const text = () => generateFor(CARD_MANIFEST, { name, symbols }).text;
  const testOf = (id) => text().split(`testWidgets('${id}'`)[1].split('testWidgets(')[0];

  it('pump every combination the cell leaves open, axes in name order', () => {
    const elevated = testOf('root[variant=elevated]');
    expect(elevated).toContain(
      `tone: ${P}CardTone.neutral,\n        variant: ${P}CardVariant.elevated,`,
    );
    expect(elevated).toContain(
      `tone: ${P}CardTone.success,\n        variant: ${P}CardVariant.elevated,`,
    );
  });

  it('assert the neutral border colour only where the success cell does not win', () => {
    const outlined = testOf('root[variant=outlined]');
    expect(outlined.match(/h\.read\('borderColor'\)/g)).toHaveLength(1);
    expect(testOf('root[tone=success,variant=outlined]')).toContain('colors.successDefault');
  });

  it('read `border: 0` as a width of 0 and the shadow as a token constant', () => {
    const elevated = testOf('root[variant=elevated]');
    expect(elevated).toContain("expect(h.read('borderWidth'), styleValue(0.0));");
    expect(elevated).toContain(`styleValue(${P}Shadow.md)`);
  });
});

describe('a widget with no axis whose icon part has a slot (Badge)', () => {
  const text = () => generateFor(BADGE_MANIFEST, { name, symbols }).text;
  const testOf = (id) => text().split(`testWidgets('${id}'`)[1].split('testWidgets(')[0];

  it('pump with the colours only, and import no widget library for enums', () => {
    expect(text()).not.toContain(`import 'package:${name}_ui/`);
    expect(testOf('root')).toContain(`${P}BadgeStyleHarness.pump(tester, colors: colors);`);
  });

  it('read the typography primitives as token constants', () => {
    const root = testOf('root');
    expect(root).toContain(`expect(h.read('fontWeight'), styleValue(${P}FontWeight.f700));`);
    expect(root).toContain(`expect(h.read('lineHeight'), styleValue(${P}LineHeight.l20));`);
  });

  it('name the part and the slot of the icon in its reads', () => {
    expect(testOf('icon>icon')).toContain("h.read('width', part: 'icon', slot: 'icon')");
    expect(testOf('icon')).toContain(`h.read('color', part: 'icon')`);
  });
});

describe('a widget whose cells read the unchecked and indeterminate states (Checkbox)', () => {
  const text = () => generateFor(CHECKBOX_MANIFEST, { name, symbols }).text;
  // A long identity puts the test's name on its own line, so split on the quoted identity.
  const testOf = (id) => text().split(`'${id}'`)[1].split('testWidgets(')[0];

  it("drive Base UI's unchecked and indeterminate states", () => {
    expect(testOf('root[state=indeterminate]')).toContain("states: const {'indeterminate'},");
    expect(
      testOf('root[exceptState=disabled+indeterminate,pointerOnly,state=hover+unchecked]'),
    ).toContain("states: const {'hover', 'unchecked'},");
  });

  it('expect the indeterminate box, not the hover border, when indeterminate is added', () => {
    const t = testOf('root[exceptState=disabled+indeterminate,pointerOnly,state=hover+unchecked]');
    expect(t).toContain("states: const {'disabled', 'hover', 'indeterminate', 'unchecked'},");
    expect(t).toContain("expect(h.read('borderColor'), styleValue(const Color(0x00000000)));");
  });

  it('read the size axis from Checkbox.Root', () => {
    expect(testOf('root[size=lg]')).toContain(`size: ${P}CheckboxSize.lg,`);
  });
});
