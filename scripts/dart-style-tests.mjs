#!/usr/bin/env node
/**
 * `pnpm dart-style-tests` — regenerate the style tests of every Flutter widget (ADR 0015, rule 6).
 * `pnpm dart-style-tests:check` — fail if a committed test, or a widget's manifest, is out of date.
 *
 * Each widget in packages/ui_dart mirrors one module of the React library. Beside it, a
 * hand-written MANIFEST, `<widget>.contract.json`, names that module and sorts every cell of its
 * style contract (`<Name>.style.json`, ADR 0014) into one of two lists:
 *   implemented     the widget draws this cell; one `testWidgets` is generated for it
 *   notApplicable   the widget does not, and a written reason says why
 * An implemented cell may also mark single properties not applicable, each with a reason, when the
 * property cannot be observed in a widget test. A key `<prop>[<axis>=<value>]` marks it not
 * applicable only where that axis has that value, and checks it everywhere else.
 *
 * WHAT THIS CATCHES THAT NOTHING ELSE WOULD.
 * A CSS change regenerates the contract, and the widget keeps building. Here it becomes a red
 * test (the widget draws another token) or a red check (a cell appeared that the manifest does not
 * sort, or the manifest sorts a cell that no longer exists). The second closes ADR 0015's quiet
 * failure: a widget can no longer ignore a cell by not mentioning it.
 *
 * WHAT IT WRITES
 *   packages/ui_dart/test/<module>/<widget>_style_generated_test.dart   one per manifest, with
 *   the module's folder in snake_case (`text-area` -> `text_area`), as Dart names directories
 * Each test pumps the widget through a hand-written harness beside it, `<widget>_style_harness.dart`,
 * which drives a state and reads a CSS property from the rendered tree. This script decides WHICH
 * value each cell expects; the harness decides HOW a property is observed.
 *
 * STATES. A widget is driven as one unit, so a state of a child part (`childState`, the CSS
 * `:has(> .input:focus-visible)`) is a state of the widget, and `exceptChildState` is `exceptState`.
 * So is a state of an ancestor part (`withinState`, the CSS `.popup[data-swipe-direction='down'] >
 * .grabber`): the ancestor is drawn by the same widget.
 * A cell of a part other than `root` is read with `part:`; `root` is the widget itself. The named
 * states are DRIVABLE_STATES; `checked`, `unchecked` and `indeterminate` are Base UI's
 * `data-checked`, `data-unchecked` and `data-indeterminate`, driven through the widget's value and,
 * for a Checkbox, its `indeterminate`. Besides the named states, a state with a value, `<attribute>=<value>` (Base UI's `data-type='success'` on a
 * Toast is `type=success`), is passed to the harness as written; the harness drives it through the
 * widget's props, and throws on one it does not know.
 *
 * AXES. An axis is a prop of the component whose type is a union of strings. A compound module
 * reads them from the component the widget mirrors: the manifest's optional `props` names its entry
 * in the prop catalogue (`Toast.Root`), and defaults to `component`. Each value is the Dart enum
 * value of the same name; a value that is a reserved word in Dart takes the axis name as a suffix
 * (`default` of `appearance` is `defaultAppearance`).
 *
 * WHICH VALUE A CELL EXPECTS. A cell does not hold the final value of its properties: a later or
 * more specific cell can override one (the cascade, which `order` and `specificity` record). For
 * every combination of the axes the cell leaves open, the test asserts each property only where
 * this cell wins the cascade among the cells that match. A cell with `exceptState` is also pumped
 * with those states added, and each property must then be what the cascade gives without it.
 *
 * VALUES. A token becomes its public Dart name, from the token build itself (`symbols` of
 * buildTokensDart): a colour role is read from the theme instance under test, so every colour
 * cell runs once per theme; any other token is a constant. A keyword becomes its literal: `0` is
 * 0.0, `transparent` is a colour with every channel 0, `solid` is BorderStyle.solid, and `none` on a
 * `*Style` property is BorderStyle.none. An `inset-ring` is read as three values, `<prop>.shape`,
 * `<prop>.width` and `<prop>.color`. Any other value fails, unless the manifest marks the property
 * not applicable.
 *
 * DETERMINISM. Manifests are found by a sorted walk, cells keep their contract order, and nothing
 * machine-specific is written. Names come from /ds.config.json, so `pnpm init-ds` and this script
 * agree on every identifier.
 */

import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import {
  DEFAULTS,
  buildTokensDart,
  dartPackageName,
  pascal,
} from '../packages/tokens/scripts/build.mjs';

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const UI_DIR = join(REPO_ROOT, 'packages', 'ui_dart');
const REACT_SRC = join(REPO_ROOT, 'packages', 'react', 'src');
const MANIFEST_SUFFIX = '.contract.json';
// `flutter test` only runs files ending in `_test.dart`, so the usual `.g.dart` suffix cannot be used.
const TEST_SUFFIX = '_style_generated_test.dart';

const cmp = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
const posix = (p) => p.split(String.fromCharCode(92)).join('/');
const rel = (p) => posix(relative(REPO_ROOT, p));

export class DartStyleTestError extends Error {
  constructor(problems) {
    super(problems.join('\n'));
    this.problems = problems;
  }
}

/** The `when` keys a generated test knows how to drive; any other key is not drivable. */
const STATE_KEYS = new Set([
  'state',
  'exceptState',
  'childState',
  'exceptChildState',
  'withinState',
  'pointerOnly',
]);
/** The states a harness drives, by their contract names. */
const DRIVABLE_STATES = new Set([
  'active',
  'checked',
  'disabled',
  'focus-visible',
  'hover',
  'indeterminate',
  'invalid',
  'unchecked',
]);
/** A state with a value, Base UI's `data-<attribute>='<value>'`: `type=success`. */
const VALUED_STATE = /^[a-z][a-z-]*=[a-z][a-z0-9-]*$/;
const drivable = (s) => DRIVABLE_STATES.has(s) || VALUED_STATE.test(s);

/** Dart's reserved words, which cannot name an enum value. */
const DART_RESERVED = new Set([
  'assert',
  'break',
  'case',
  'catch',
  'class',
  'const',
  'continue',
  'default',
  'do',
  'else',
  'enum',
  'extends',
  'false',
  'final',
  'finally',
  'for',
  'if',
  'in',
  'is',
  'new',
  'null',
  'rethrow',
  'return',
  'super',
  'switch',
  'this',
  'throw',
  'true',
  'try',
  'var',
  'void',
  'while',
  'with',
]);

/** The Dart enum value of an axis value: itself, or `<value><Axis>` when it is a reserved word. */
export const dartEnumValue = (axis, value) =>
  DART_RESERVED.has(value) ? `${value}${pascal([axis])}` : value;

/** `borderColor[appearance=card]` -> { prop, axis, value }, or null for a plain property name. */
function conditionalProp(key) {
  const m = /^([A-Za-z.]+)\[([A-Za-z]+)=([A-Za-z0-9_-]+)\]$/.exec(key);
  return m ? { prop: m[1], axis: m[2], value: m[3] } : null;
}

/** Keyword values, as the Dart literal a harness returns for them. */
const KEYWORDS = {
  0: '0.0',
  transparent: 'const Color(0x00000000)',
  solid: 'BorderStyle.solid',
};

/** The Dart literal of a keyword for one property, or null. `none` is a style only on `*Style`. */
function keywordLiteral(keyword, prop) {
  if (keyword === 'none') return /Style$/.test(prop) ? 'BorderStyle.none' : null;
  return Object.hasOwn(KEYWORDS, keyword) ? KEYWORDS[keyword] : null;
}

/**
 * The states a cell needs and the states that switch it off, with the child part's and the
 * ancestor part's states folded into the widget's (see STATES above). `unsupported` names a condition that cannot be folded.
 */
function stateSets(when = {}) {
  const required = [
    ...(when.state ?? []),
    ...(when.childState?.state ?? []),
    ...(when.withinState ?? []),
  ];
  const excluded = [...(when.exceptState ?? []), ...(when.exceptChildState?.state ?? [])];
  const unsupported = [];
  if (when.childState?.exceptState) unsupported.push('childState.exceptState');
  if (when.exceptChildState?.exceptState) unsupported.push('exceptChildState.exceptState');
  return { required: [...new Set(required)], excluded: [...new Set(excluded)], unsupported };
}

/** A child-state condition in a cell identity: `input:invalid`, `input:!disabled`, `*:hover`. */
function childStateId(v) {
  const states = [...(v.state ?? []), ...(v.exceptState ?? []).map((s) => `!${s}`)];
  return `${v.part ?? '*'}:${states.join('+')}`;
}

/**
 * A cell's identity in a manifest: part, slot and conditions, which together say what the CSS
 * selector says. `root`, `root[size=sm]`, `root>icon[size=lg]`,
 * `root[exceptState=disabled,pointerOnly,state=hover,variant=primary]`. Keys are sorted; a list is
 * joined with `+`. Two cells with the same identity are told apart by `@<order>`.
 */
export function cellIds(cells) {
  const base = cells.map((c) => {
    const keys = Object.keys(c.when ?? {}).sort(cmp);
    const conds = keys.map((k) => {
      const v = c.when[k];
      if (v === true) return k;
      if (Array.isArray(v)) return `${k}=${v.join('+')}`;
      if (v && typeof v === 'object' && ('state' in v || 'exceptState' in v))
        return `${k}=${childStateId(v)}`;
      if (v && typeof v === 'object') return `${k}=${JSON.stringify(v)}`;
      return `${k}=${v}`;
    });
    return `${c.part}${c.slot ? `>${c.slot}` : ''}${conds.length ? `[${conds.join(',')}]` : ''}`;
  });
  const seen = new Map();
  for (const id of base) seen.set(id, (seen.get(id) ?? 0) + 1);
  return base.map((id, i) => (seen.get(id) > 1 ? `${id}@${cells[i].order}` : id));
}

/** `"sm" | "md" | "lg"` -> ['sm', 'md', 'lg'], or null when the type is not a string union. */
function unionValues(type) {
  const parts = String(type)
    .split('|')
    .map((s) => s.trim());
  if (!parts.every((p) => /^"[A-Za-z][A-Za-z0-9_]*"$/.test(p))) return null;
  return parts.map((p) => p.slice(1, -1));
}

const snake = (s) => s.replace(/([a-z0-9])([A-Z])/g, '$1_$2').toLowerCase();

/** Lexicographic comparison of specificity, then source order: which of two cells wins. */
const beats = (a, b) => {
  for (let i = 0; i < 3; i++) {
    if (a.specificity[i] !== b.specificity[i]) return a.specificity[i] > b.specificity[i];
  }
  return a.order > b.order;
};

function matches(cell, part, slot, config) {
  if (cell.part !== part || (cell.slot ?? null) !== (slot ?? null)) return false;
  const when = cell.when ?? {};
  for (const [k, v] of Object.entries(when)) {
    if (STATE_KEYS.has(k)) continue;
    if (!(k in config.axes)) return false; // a condition the test cannot set never matches
    if (config.axes[k] !== v) return false;
  }
  const { required, excluded } = stateSets(when);
  if (required.some((s) => !config.states.includes(s))) return false;
  if (excluded.some((s) => config.states.includes(s))) return false;
  return true;
}

/** The cell that sets `prop` on part/slot in this configuration, or null. */
function winner(cells, part, slot, prop, config) {
  let best = null;
  for (const c of cells) {
    if (!matches(c, part, slot, config) || !(prop in c.props)) continue;
    if (best === null || beats(c, best)) best = c;
  }
  return best;
}

/** Every combination of the axes, in axis order then value order. */
function combinations(axes, fixed) {
  let out = [{}];
  for (const [axis, values] of axes) {
    const take = axis in fixed ? [fixed[axis]] : values;
    out = out.flatMap((o) => take.map((v) => ({ ...o, [axis]: v })));
  }
  return out;
}

/**
 * Generate the test file for one manifest. Returns `{ path, text }`; throws DartStyleTestError
 * with every problem found.
 */
export function generateFor(manifestPath, { name, symbols, reactSrc = REACT_SRC }) {
  const problems = [];
  const where = rel(manifestPath);
  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
  const { module, component } = manifest;
  const propsOf = manifest.props ?? component;
  if (typeof module !== 'string' || typeof component !== 'string') {
    throw new DartStyleTestError([`${where}: needs "module" and "component"`]);
  }
  const stylePath = join(reactSrc, module, `${component}.style.json`);
  const propsPath = join(reactSrc, module, `${component}.props.json`);
  for (const p of [stylePath, propsPath]) {
    if (!existsSync(p)) problems.push(`${where}: ${rel(p)} does not exist`);
  }
  if (problems.length) throw new DartStyleTestError(problems);
  const contract = JSON.parse(readFileSync(stylePath, 'utf8'));
  const props = JSON.parse(readFileSync(propsPath, 'utf8')).components?.[propsOf]?.props;
  if (!props) throw new DartStyleTestError([`${where}: ${propsOf} is not in ${rel(propsPath)}`]);

  const cells = contract.cells;
  const ids = cellIds(cells);
  const implemented = manifest.implemented ?? {};
  const notApplicable = manifest.notApplicable ?? {};

  // ---- every cell sorted, and nothing else (ADR 0015, the quiet failure) ----
  const known = new Set(ids);
  for (const id of ids) {
    const inI = id in implemented;
    const inN = id in notApplicable;
    if (!inI && !inN)
      problems.push(`${where}: cell ${id} is neither implemented nor notApplicable`);
    if (inI && inN) problems.push(`${where}: cell ${id} is both implemented and notApplicable`);
  }
  for (const id of [...Object.keys(implemented), ...Object.keys(notApplicable)].sort(cmp)) {
    if (!known.has(id)) problems.push(`${where}: cell ${id} is not in ${rel(stylePath)}`);
  }
  for (const [id, reason] of Object.entries(notApplicable)) {
    if (typeof reason !== 'string' || !reason.trim())
      problems.push(`${where}: notApplicable ${id} needs a written reason`);
  }

  // ---- the axes: props of the component whose type is a union of strings ----
  const axisNames = new Set();
  for (const c of cells)
    for (const k of Object.keys(c.when ?? {})) if (!STATE_KEYS.has(k)) axisNames.add(k);
  const axes = [];
  for (const axis of [...axisNames].sort(cmp)) {
    const values = props[axis] ? unionValues(props[axis].type) : null;
    if (values) axes.push([axis, values]);
  }
  const axisSet = new Set(axes.map(([a]) => a));

  // ---- names, all derived from the config and the token build ----
  const prefix = pascal([name]);
  const widget = `${prefix}${component}`;
  const harness = `${widget}StyleHarness`;
  const fileStem = `${String(name).replace(/-/g, '_')}_${snake(component)}`;
  const tokensPkg = dartPackageName(name);
  const uiPkg = dartPackageName(name, 'ui');
  const colorsClass = symbols.colorsClass;
  const enumOf = (axis) => `${widget}${pascal([axis])}`;

  // Color and BorderStyle, for keyword literals, come from Flutter's painting library.
  let usesPainting = false;
  // A list of `{ read, expr, themed }`, one per value the harness reads, or null.
  const valueOf = (value, id, prop) => {
    if ('token' in value) {
      const key = value.token;
      if (key in symbols.roles)
        return [{ read: prop, expr: `colors.${symbols.roles[key]}`, themed: true }];
      if (key in symbols.constants)
        return [{ read: prop, expr: symbols.constants[key], themed: false }];
      problems.push(`${where}: ${id}: ${prop}: token ${key} has no public Dart name`);
      return null;
    }
    if ('keyword' in value) {
      const literal = keywordLiteral(value.keyword, prop);
      if (literal !== null) {
        if (value.keyword !== '0') usesPainting = true;
        return [{ read: prop, expr: literal, themed: false }];
      }
    }
    if (value.shape === 'inset-ring') {
      const width = valueOf(value.width, id, `${prop}.width`);
      const color = valueOf(value.color, id, `${prop}.color`);
      if (!width || !color) return null;
      return [{ read: `${prop}.shape`, expr: "'inset-ring'", themed: false }, ...width, ...color];
    }
    problems.push(
      `${where}: ${id}: ${prop}: ${JSON.stringify(value)} has no Dart equivalent here; ` +
        'mark the property notApplicable with a reason',
    );
    return null;
  };

  // ---- one testWidgets per implemented cell ----
  const tests = [];
  cells.forEach((cell, i) => {
    const id = ids[i];
    const entry = implemented[id];
    if (entry === undefined) return;
    const naProps = {};
    // Properties not applicable only where an axis has a value: `prop[axis=value]`.
    const naWhen = [];
    for (const [key, reason] of Object.entries(entry?.notApplicable ?? {})) {
      const cond = conditionalProp(key);
      const prop = cond ? cond.prop : key;
      if (cond) naWhen.push(cond);
      else naProps[key] = reason;
      if (!(prop in cell.props))
        problems.push(`${where}: ${id}: ${prop} is not a property of the cell`);
      if (cond && !axes.some(([a, vs]) => a === cond.axis && vs.includes(cond.value)))
        problems.push(
          `${where}: ${id}: ${key}: ${cond.axis}=${cond.value} is not a value of an axis`,
        );
      if (typeof reason !== 'string' || !reason.trim())
        problems.push(`${where}: ${id}: notApplicable ${key} needs a written reason`);
    }
    const when = cell.when ?? {};
    for (const k of Object.keys(when)) {
      if (!STATE_KEYS.has(k) && !axisSet.has(k))
        problems.push(`${where}: ${id}: the condition ${k} cannot be driven by a test`);
    }
    const sets = stateSets(when);
    for (const u of sets.unsupported)
      problems.push(`${where}: ${id}: the condition ${u} cannot be driven by a test`);
    const states = [...sets.required].sort(cmp);
    const except = [...sets.excluded].sort(cmp);
    for (const s of [...states, ...except]) {
      if (!drivable(s)) problems.push(`${where}: ${id}: the state ${s} cannot be driven`);
    }
    const checked = Object.keys(cell.props)
      .filter((p) => !(p in naProps))
      .sort(cmp);
    if (checked.length === 0) {
      problems.push(`${where}: ${id}: implemented, but every property is notApplicable`);
      return;
    }
    const fixed = Object.fromEntries(Object.entries(when).filter(([k]) => axisSet.has(k)));

    const blocks = [];
    const won = new Set();
    const addBlock = (axesValues, configStates, assertFor) => {
      const config = { axes: axesValues, states: configStates };
      const expects = [];
      for (const prop of checked) {
        if (naWhen.some((n) => n.prop === prop && axesValues[n.axis] === n.value)) continue;
        const w = winner(cells, cell.part, cell.slot, prop, config);
        const expected = assertFor(w);
        if (!expected) continue;
        const values = valueOf(expected.props[prop], id, prop);
        if (!values) continue;
        if (expected === cell) won.add(prop);
        // `root` is the widget itself; any other part is named.
        const partArg = cell.part === 'root' ? '' : `, part: '${cell.part}'`;
        const slotArg = cell.slot ? `, slot: '${cell.slot}'` : '';
        for (const v of values) {
          const args = [`h.read('${v.read}'${partArg}${slotArg})`, `styleValue(${v.expr})`];
          expects.push({ args, ...v });
        }
      }
      if (expects.length) blocks.push({ axesValues, states: configStates, expects });
    };
    for (const combo of combinations(axes, fixed)) {
      addBlock(combo, states, (w) => (w === cell ? cell : null));
    }
    if (except.length) {
      // `:not(<states>)`: with those states added this cell must not apply.
      const withExcept = [...new Set([...states, ...except])].sort(cmp);
      for (const combo of combinations(axes, fixed)) addBlock(combo, withExcept, (w) => w);
    }
    for (const prop of checked) {
      if (!won.has(prop))
        problems.push(
          `${where}: ${id}: ${prop} never wins the cascade in any configuration; ` +
            'mark it notApplicable with a reason',
        );
    }
    tests.push({ id, order: cell.order, blocks });
  });
  if (problems.length) throw new DartStyleTestError(problems);

  // ---- print ----
  // Laid out as `dart format` lays it out at 80 columns, without running Dart: this check runs
  // where only Node is installed. Only the test head and each expectation are laid out by
  // width. The head holds a cell's identity and no brand name; an expectation is measured as if the
  // brand were the template's, so renaming the brand never changes the layout.
  const WIDTH = 80;
  const brand = new RegExp(`(?<![A-Za-z0-9])${prefix}(?=[A-Z])`, 'g');
  const measured = (line) => line.replace(brand, 'Ds').length;
  const expectLines = (n, [read, value]) => {
    const one = `expect(${read}, ${value});`;
    if (n + measured(one) <= WIDTH) return [one];
    return ['expect(', `  ${read},`, `  ${value},`, ');'];
  };
  const pumpLines = (n, args) => {
    const one = `final h = await ${harness}.pump(${args.join(', ')});`;
    if (n + measured(one) <= WIDTH) return [one];
    return [`final h = await ${harness}.pump(`, ...args.map((a) => `  ${a},`), ');'];
  };
  const out = [];
  out.push(
    `// GENERATED by scripts/dart-style-tests.mjs from ${rel(stylePath)}`,
    `// and ${rel(manifestPath)} — do not edit.`,
    '// Change the CSS Module or the manifest and run `pnpm dart-style-tests`.',
    '',
    `import 'package:${tokensPkg}/${tokensPkg}.dart';`,
    // The widget's library is needed only for its axis enums; the harness imports the widget.
    ...(axes.length ? [`import 'package:${uiPkg}/${uiPkg}.dart';`] : []),
    ...(usesPainting ? ["import 'package:flutter/painting.dart';"] : []),
    "import 'package:flutter_test/flutter_test.dart';",
    '',
    `import '${fileStem}_style_harness.dart';`,
    '',
    // The comment keeps the list on one line per theme whatever the class name's length, so the
    // layout never depends on the brand and a file renamed by `pnpm init-ds` stays generated.
    `const List<${colorsClass}> themes = <${colorsClass}>[`,
    '  // Every instance of the colours class, in resolver order.',
    ...symbols.themes.map((t) => `  ${colorsClass}.${t},`),
    '];',
    '',
    'void main() {',
  );
  tests.forEach((t, ti) => {
    const body = [];
    t.blocks.forEach((b, bi) => {
      const themed = b.expects.some((e) => e.themed);
      // Each configuration is its own block, so each has its own `h`.
      if (bi > 0) body.push('');
      body.push(themed ? 'for (final colors in themes) {' : '{');
      const args = [
        'tester',
        `colors: ${themed ? 'colors' : `${colorsClass}.fallback`}`,
        ...axes.map(
          ([axis]) => `${axis}: ${enumOf(axis)}.${dartEnumValue(axis, b.axesValues[axis])}`,
        ),
      ];
      if (b.states.length) args.push(`states: const {${b.states.map((s) => `'${s}'`).join(', ')}}`);
      body.push({ pump: args });
      for (const e of b.expects) body.push({ expect: e.args });
      body.push('  await h.dispose();', '}');
    });
    if (ti > 0) out.push('');
    out.push(`  // ${component}.style.json, the cell at order ${t.order}.`);
    const head = `  testWidgets('${t.id}', (tester) async {`;
    // A pump and an expectation sit two columns inside their block.
    const indent = (n) => (l) => {
      if (typeof l === 'string') return [l ? ' '.repeat(n) + l : l];
      const lines = l.pump ? pumpLines(n + 2, l.pump) : expectLines(n + 2, l.expect);
      return lines.map((x) => ' '.repeat(n + 2) + x);
    };
    if (head.length <= WIDTH) {
      out.push(head, ...body.flatMap(indent(4)), '  });');
    } else if (`  testWidgets('${t.id}', (`.length <= WIDTH) {
      // The formatter splits the parameter list before it splits the arguments.
      out.push(`  testWidgets('${t.id}', (`, '    tester,', '  ) async {');
      out.push(...body.flatMap(indent(4)), '  });');
    } else {
      out.push('  testWidgets(', `    '${t.id}',`, '    (tester) async {');
      out.push(...body.flatMap(indent(6)), '    },', '  );');
    }
  });
  out.push('}', '');

  // Dart names directories in snake_case: the React module `text-area` is the folder `text_area`.
  const path = join(UI_DIR, 'test', module.replace(/-/g, '_'), `${fileStem}${TEST_SUFFIX}`);
  return { path, text: out.join('\n'), tests: tests.length };
}

/** Every manifest under packages/ui_dart/lib/src, by a sorted walk. */
function manifests(dir) {
  const found = [];
  const walk = (d) => {
    if (!existsSync(d)) return;
    for (const e of readdirSync(d, { withFileTypes: true }).sort((a, b) => cmp(a.name, b.name))) {
      if (e.isDirectory()) walk(join(d, e.name));
      else if (e.name.endsWith(MANIFEST_SUFFIX)) found.push(join(d, e.name));
    }
  };
  walk(join(dir, 'lib', 'src'));
  return found;
}

/** Every generated test file under packages/ui_dart/test. */
function generatedTests(dir) {
  const found = [];
  const walk = (d) => {
    if (!existsSync(d)) return;
    for (const e of readdirSync(d, { withFileTypes: true }).sort((a, b) => cmp(a.name, b.name))) {
      if (e.isDirectory()) walk(join(d, e.name));
      else if (e.name.endsWith(TEST_SUFFIX)) found.push(join(d, e.name));
    }
  };
  walk(join(dir, 'test'));
  return found;
}

/** Build every test file; throws DartStyleTestError listing every problem in every manifest. */
export function generateAll({
  uiDir = UI_DIR,
  config = DEFAULTS.config,
  resolver = DEFAULTS.resolver,
} = {}) {
  const { name } = JSON.parse(readFileSync(config, 'utf8'));
  const { symbols } = buildTokensDart({ resolverPath: resolver, name });
  const problems = [];
  const files = [];
  for (const m of manifests(uiDir)) {
    try {
      files.push(generateFor(m, { name, symbols }));
    } catch (error) {
      if (!(error instanceof DartStyleTestError)) throw error;
      problems.push(...error.problems);
    }
  }
  if (problems.length) throw new DartStyleTestError(problems);
  return files;
}

function main() {
  const check = process.argv.includes('--check');
  let files;
  try {
    files = generateAll();
  } catch (error) {
    if (!(error instanceof DartStyleTestError) && error?.name !== 'TokenBuildError') throw error;
    console.error(
      `Dart style tests cannot be generated (${error.problems.length} problem(s)):\n  ` +
        error.problems.join('\n  '),
    );
    process.exitCode = 1;
    return;
  }
  const wanted = new Set(files.map((f) => f.path));
  const stale = generatedTests(UI_DIR).filter((p) => !wanted.has(p));
  if (check) {
    const drift = [];
    for (const f of files) {
      if (!existsSync(f.path)) drift.push(`${rel(f.path)} is missing`);
      else if (readFileSync(f.path, 'utf8') !== f.text) drift.push(`${rel(f.path)} differs`);
    }
    for (const p of stale) drift.push(`${rel(p)} has no manifest`);
    if (drift.length) {
      console.error(
        `The generated Dart style tests are out of date (${drift.length} problem(s)):\n  ` +
          `${drift.join('\n  ')}\nRun \`pnpm dart-style-tests\` and commit the result.`,
      );
      process.exitCode = 1;
      return;
    }
    console.log(`Dart style tests match their contracts: ${files.length} file(s).`);
    return;
  }
  for (const p of stale) rmSync(p);
  for (const f of files) {
    mkdirSync(dirname(f.path), { recursive: true });
    writeFileSync(f.path, f.text);
    console.log(`${rel(f.path)}: ${f.tests} test(s).`);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) main();
