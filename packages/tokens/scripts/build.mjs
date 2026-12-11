#!/usr/bin/env node
/**
 * `pnpm build` (in @<scope>/tokens) — compile the DTCG token sources into build/tokens.css and
 * into the Dart package at packages/tokens_dart/ (ADR 0013). With `--check`, write nothing and
 * fail if the committed Dart package differs from what this build would generate.
 *
 * The shape of the output is decided in ADR 0009
 * (docs/ADR/0009-tokens-build-to-one-stylesheet-of-custom-properties-and-the-theme-is-a-root-attribute.md):
 *
 *   - a token path becomes --<tokenPrefix>-<path joined with ->; the prefix comes from
 *     /ds.config.json and is never written here;
 *   - a reference stays a reference: {a.b} is emitted as var(--<tokenPrefix>-a-b);
 *   - values are emitted as authored: px, ms, unitless numbers, hex, and rgb(r g b / a) for a
 *     colour with alpha;
 *   - every set token is declared on :root; each modifier context on
 *     [data-<dataPrefix>-<modifier>='<context>'], and the default context on :root as well.
 *
 * WHAT IT CATCHES THAT NOTHING ELSE WOULD. A broken reference, a mode file that is missing a path,
 * or a value the build cannot print produce no error anywhere: the browser silently drops a
 * declaration whose var() points at nothing. This script exits non-zero on every one of them
 * (rule 8), so `pnpm build` in CI turns them into a red build. It never skips a token.
 *
 * THE DART OUTPUT (ADR 0013) is generated from the same resolved token set and is committed to git,
 * because pub installs a `git:` dependency without running Node:
 *
 *   - colour primitives (set tokens of $type color) are members of a library-private class, so a
 *     consumer cannot import them; the semantic roles reference them, never a literal they resolve to;
 *   - the theme modifier becomes one ThemeExtension class of colour roles, one const instance per
 *     context, and the resolver's default context is also exposed as `fallback`;
 *   - every other collection is a public `abstract final class` of `static const` members.
 *
 * It fails on everything the CSS output fails on, and also on two paths that would produce the same
 * Dart identifier, an identifier that is a Dart reserved word, and a value Flutter cannot express.
 *
 * Plain Node, node: builtins only. Output is deterministic: names are sorted by code point, and
 * nothing machine-specific (paths, time) is written.
 */

import { readFileSync, writeFileSync, mkdirSync, readdirSync, existsSync, rmSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const PACKAGE_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const REPO_ROOT = resolve(PACKAGE_ROOT, '..', '..');

export const DEFAULTS = {
  resolver: join(PACKAGE_ROOT, 'tokens', 'tokens.resolver.json'),
  config: join(REPO_ROOT, 'ds.config.json'),
  out: join(PACKAGE_ROOT, 'build', 'tokens.css'),
  dartOut: join(REPO_ROOT, 'packages', 'tokens_dart'),
};

export class TokenBuildError extends Error {
  constructor(problems) {
    super(problems.join('\n'));
    this.problems = problems;
  }
}

/** Code-point comparison. Never localeCompare: its order depends on the machine's locale. */
const byCodePoint = (a, b) => (a < b ? -1 : a > b ? 1 : 0);

// A segment becomes part of a custom-property name, so it is held to what is safe unescaped there.
const SEGMENT = /^[A-Za-z0-9_-]+$/;
const REFERENCE = /^\{([^{}]+)\}$/;

// ---- loading ----------------------------------------------------------------------------------

function readJson(file, problems) {
  try {
    return JSON.parse(readFileSync(file, 'utf8'));
  } catch (error) {
    problems.push(`cannot read ${file}: ${error.message}`);
    return null;
  }
}

/** A resolver source: a `$ref` to a token file beside the resolver, or an inline token tree. */
function loadSource(source, resolverDir, where, problems) {
  if (source && typeof source === 'object' && '$ref' in source) {
    const ref = source.$ref;
    if (typeof ref !== 'string' || ref.includes('#')) {
      problems.push(`${where}: unsupported $ref ${JSON.stringify(ref)} (only whole files)`);
      return null;
    }
    const tree = readJson(join(resolverDir, ref), problems);
    return tree && { label: ref, tree };
  }
  if (source && typeof source === 'object') return { label: `${where} (inline)`, tree: source };
  problems.push(`${where}: a source must be an object`);
  return null;
}

/**
 * Flatten one token tree into `path -> token`. `$type` set on a group is inherited by everything
 * under it; every other `$` key is metadata and ignored.
 */
function flatten(tree, label, problems) {
  const out = new Map();
  const walk = (node, path, inheritedType) => {
    const type = typeof node.$type === 'string' ? node.$type : inheritedType;
    if ('$value' in node) {
      out.set(path.join('.'), { path, value: node.$value, type, source: label });
      return;
    }
    for (const key of Object.keys(node).sort(byCodePoint)) {
      if (key.startsWith('$')) continue;
      const child = node[key];
      if (!SEGMENT.test(key)) {
        problems.push(
          `${label}: ${[...path, key].join('.')}: name segment "${key}" is not [A-Za-z0-9_-]`,
        );
        continue;
      }
      if (!child || typeof child !== 'object' || Array.isArray(child)) {
        problems.push(`${label}: ${[...path, key].join('.')}: expected a token or a group`);
        continue;
      }
      walk(child, [...path, key], type);
    }
  };
  walk(tree, [], undefined);
  return out;
}

/** Merge sources into one collection, failing on a path declared twice. */
function merge(sources, scope, problems) {
  const merged = new Map();
  for (const { label, tree } of sources) {
    for (const [key, token] of flatten(tree, label, problems)) {
      if (merged.has(key)) {
        problems.push(
          `${scope}: ${key} is declared in both ${merged.get(key).source} and ${label}`,
        );
        continue;
      }
      merged.set(key, token);
    }
  }
  return merged;
}

function loadResolver(resolverPath, problems) {
  const resolver = readJson(resolverPath, problems);
  if (!resolver) return null;
  const dir = dirname(resolverPath);

  const sets = new Map();
  for (const name of Object.keys(resolver.sets ?? {}).sort(byCodePoint)) {
    const sources = (resolver.sets[name].sources ?? [])
      .map((s, i) => loadSource(s, dir, `sets.${name}.sources[${i}]`, problems))
      .filter(Boolean);
    sets.set(name, sources);
  }

  const modifiers = new Map();
  for (const name of Object.keys(resolver.modifiers ?? {}).sort(byCodePoint)) {
    const modifier = resolver.modifiers[name];
    if (!SEGMENT.test(name)) problems.push(`modifiers.${name}: name is not [A-Za-z0-9_-]`);
    const contexts = new Map();
    for (const ctx of Object.keys(modifier.contexts ?? {}).sort(byCodePoint)) {
      if (!SEGMENT.test(ctx))
        problems.push(`modifiers.${name}.contexts.${ctx}: name is not [A-Za-z0-9_-]`);
      const sources = (modifier.contexts[ctx] ?? [])
        .map((s, i) => loadSource(s, dir, `modifiers.${name}.contexts.${ctx}[${i}]`, problems))
        .filter(Boolean);
      contexts.set(ctx, sources);
    }
    if (contexts.size === 0) problems.push(`modifiers.${name}: declares no contexts`);
    if (!contexts.has(modifier.default)) {
      problems.push(
        `modifiers.${name}: default ${JSON.stringify(modifier.default)} is not one of its contexts`,
      );
    }
    modifiers.set(name, { contexts, default: modifier.default });
  }

  // resolutionOrder must name exactly the declared sets and modifiers; anything else is a resolver
  // shape this build does not understand, and guessing at it would emit a stylesheet silently wrong.
  if (resolver.resolutionOrder !== undefined) {
    const named = new Set();
    for (const entry of resolver.resolutionOrder) {
      const m = /^#\/(sets|modifiers)\/([^/]+)$/.exec(entry?.$ref ?? '');
      if (!m || !(m[1] === 'sets' ? sets : modifiers).has(m[2])) {
        problems.push(`resolutionOrder: unsupported entry ${JSON.stringify(entry)}`);
        continue;
      }
      named.add(`${m[1]}/${m[2]}`);
    }
    for (const s of sets.keys())
      if (!named.has(`sets/${s}`)) problems.push(`resolutionOrder: omits set ${s}`);
    for (const m of modifiers.keys())
      if (!named.has(`modifiers/${m}`)) problems.push(`resolutionOrder: omits modifier ${m}`);
  }

  return { sets, modifiers };
}

// ---- values -----------------------------------------------------------------------------------

const num = (n) => String(n);
const isNum = (n) => typeof n === 'number' && Number.isFinite(n);
const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);

const GENERIC_FAMILIES = new Set([
  'serif',
  'sans-serif',
  'monospace',
  'cursive',
  'fantasy',
  'system-ui',
  'ui-serif',
  'ui-sans-serif',
  'ui-monospace',
  'ui-rounded',
  'math',
  'emoji',
  'fangsong',
]);

/**
 * Validate an sRGB colour value and return its 8-bit channels and its alpha. Shared by both outputs,
 * so they accept exactly the same colour shapes. The hex, when present, wins over the components.
 */
function parseColor(v) {
  const keys = ['alpha', 'colorSpace', 'components', 'hex'];
  if (!isObj(v) || v.colorSpace !== 'srgb' || Object.keys(v).some((k) => !keys.includes(k))) {
    throw 'expected an sRGB colour object { colorSpace: "srgb", components, alpha?, hex? }';
  }
  if (!Array.isArray(v.components) || v.components.length !== 3 || !v.components.every(isNum)) {
    throw 'colour components must be three numbers';
  }
  let channels;
  if (v.hex !== undefined) {
    const m = /^#([0-9a-fA-F]{6})$/.exec(v.hex);
    if (!m) throw `colour hex ${JSON.stringify(v.hex)} is not #rrggbb`;
    channels = [0, 2, 4].map((i) => parseInt(m[1].slice(i, i + 2), 16));
  } else {
    channels = v.components.map((c) => Math.round(c * 255));
  }
  const alpha = v.alpha ?? 1;
  if (!isNum(alpha) || alpha < 0 || alpha > 1) throw 'colour alpha must be a number from 0 to 1';
  return { channels, alpha };
}

/**
 * Serializers per $type. Each returns a CSS string, or throws a plain string describing the shape it
 * cannot print. `ref` turns a `{a.b}` string into var(); composite fields accept references too.
 */
function serializers(ref) {
  const sub = (value, serialize) =>
    typeof value === 'string' && REFERENCE.test(value) ? ref(value) : serialize(value);

  const dimension = (v, units = ['px', 'rem']) => {
    if (!isObj(v) || !isNum(v.value) || !units.includes(v.unit) || Object.keys(v).length !== 2) {
      throw `expected { value: <number>, unit: ${units.map((u) => `"${u}"`).join(' | ')} }`;
    }
    return `${num(v.value)}${v.unit}`;
  };

  const color = (v) => {
    const { channels, alpha } = parseColor(v);
    if (alpha === 1) {
      return v.hex !== undefined
        ? v.hex.toLowerCase()
        : `#${channels.map((c) => c.toString(16).padStart(2, '0')).join('')}`;
    }
    return `rgb(${channels.join(' ')} / ${num(alpha)})`;
  };

  const shadowLayer = (layer) => {
    const keys = ['blur', 'color', 'inset', 'offsetX', 'offsetY', 'spread'];
    if (!isObj(layer) || Object.keys(layer).some((k) => !keys.includes(k))) {
      throw 'expected shadow layer { color, offsetX, offsetY, blur, spread, inset? }';
    }
    for (const k of ['color', 'offsetX', 'offsetY', 'blur', 'spread']) {
      if (layer[k] === undefined) throw `shadow layer is missing ${k}`;
    }
    if (layer.inset !== undefined && typeof layer.inset !== 'boolean')
      throw 'shadow inset must be a boolean';
    const parts = ['offsetX', 'offsetY', 'blur', 'spread'].map((k) =>
      sub(layer[k], (d) => dimension(d)),
    );
    parts.push(sub(layer.color, color));
    return (layer.inset ? 'inset ' : '') + parts.join(' ');
  };

  return {
    color,
    dimension: (v) => dimension(v),
    duration: (v) => dimension(v, ['ms', 's']),
    number: (v) => {
      if (!isNum(v)) throw 'expected a number';
      return num(v);
    },
    fontWeight: (v) => {
      if (!isNum(v) || v < 1 || v > 1000) throw 'expected a number from 1 to 1000';
      return num(v);
    },
    fontFamily: (v) => {
      const names = typeof v === 'string' ? [v] : v;
      if (
        !Array.isArray(names) ||
        names.length === 0 ||
        !names.every((n) => typeof n === 'string' && n)
      ) {
        throw 'expected a family name or a non-empty array of family names';
      }
      return names
        .map((n) => (GENERIC_FAMILIES.has(n) ? n : `"${n.replace(/["\\]/g, '\\$&')}"`))
        .join(', ');
    },
    shadow: (v) => {
      const layers = Array.isArray(v) ? v : [v];
      if (layers.length === 0) throw 'expected a shadow layer or a non-empty array of layers';
      return layers.map((l) => sub(l, shadowLayer)).join(', ');
    },
  };
}

/** Every `{a.b}` reference anywhere inside a value. */
function referencesIn(value) {
  if (typeof value === 'string') {
    const m = REFERENCE.exec(value);
    return m ? [m[1]] : [];
  }
  if (Array.isArray(value)) return value.flatMap(referencesIn);
  if (isObj(value)) return Object.values(value).flatMap(referencesIn);
  return [];
}

// ---- resolution (shared by both outputs) ------------------------------------------------------

/** A token's own or inherited $type, or, for a pure alias, the type of what it points at. */
function typeOf(key, ns, seen = new Set()) {
  const token = ns.get(key);
  if (!token) return undefined;
  if (token.type) return token.type;
  const m = typeof token.value === 'string' && REFERENCE.exec(token.value);
  if (!m || seen.has(key)) return undefined;
  seen.add(key);
  return typeOf(m[1], ns, seen);
}

/**
 * Load the resolver and check everything that does not depend on the output format: paths declared
 * twice, contexts of one modifier that declare different paths, a path in both a set and a context,
 * references to nothing, and cycles. `checkNames(base, blocks)` runs before the reference checks, so
 * an output's own name collisions are reported in the same run. Throws TokenBuildError.
 */
function resolveTokens(resolverPath, problems, checkNames) {
  const loaded = loadResolver(resolverPath, problems);
  if (!loaded || problems.length) throw new TokenBuildError(problems);

  // One collection per set; sets share :root, so a path in two sets is a duplicate too.
  const base = merge([...loaded.sets.values()].flat(), 'sets', problems);

  // Each modifier context is its own collection, emitted in its own block.
  const blocks = []; // { modifier, context, isDefault, tokens }
  for (const [modifier, { contexts, default: def }] of loaded.modifiers) {
    let firstKeys = null;
    let firstContext = null;
    for (const [context, sources] of contexts) {
      const tokens = merge(sources, `modifiers.${modifier}.contexts.${context}`, problems);
      for (const key of tokens.keys()) {
        if (base.has(key))
          problems.push(`${modifier}/${context}: ${key} is also declared in a set`);
      }
      // Rule 8: two contexts of one modifier must declare the same paths.
      const keys = [...tokens.keys()].sort(byCodePoint);
      if (firstKeys === null) {
        firstKeys = keys;
        firstContext = context;
      } else {
        const a = new Set(firstKeys);
        const b = new Set(keys);
        for (const k of firstKeys)
          if (!b.has(k))
            problems.push(`${modifier}/${context}: missing ${k}, declared in ${firstContext}`);
        for (const k of keys)
          if (!a.has(k))
            problems.push(`${modifier}/${context}: declares ${k}, missing in ${firstContext}`);
      }
      blocks.push({ modifier, context, isDefault: context === def, tokens });
    }
  }

  checkNames(base, blocks);

  // The namespaces a reference is resolved in: the sets alone if there is no modifier, otherwise
  // the sets plus each context in turn, so a reference must exist under every theme.
  const namespaces =
    blocks.length === 0
      ? [{ label: 'sets', tokens: base }]
      : blocks.map((b) => ({
          label: `${b.modifier}/${b.context}`,
          tokens: new Map([...base, ...b.tokens]),
        }));

  for (const ns of namespaces) {
    // Missing targets.
    for (const [key, token] of ns.tokens) {
      for (const target of referencesIn(token.value)) {
        if (!ns.tokens.has(target))
          problems.push(`${ns.label}: ${key} references {${target}}, which does not exist`);
      }
    }
    // Cycles: depth-first over reference edges.
    const state = new Map(); // key -> 'visiting' | 'done'
    const visit = (key, trail) => {
      if (state.get(key) === 'done' || !ns.tokens.has(key)) return;
      if (state.get(key) === 'visiting') {
        const loop = [...trail.slice(trail.indexOf(key)), key];
        problems.push(`${ns.label}: reference cycle ${loop.join(' -> ')}`);
        return;
      }
      state.set(key, 'visiting');
      for (const target of referencesIn(ns.tokens.get(key).value)) visit(target, [...trail, key]);
      state.set(key, 'done');
    };
    for (const key of [...ns.tokens.keys()].sort(byCodePoint)) visit(key, []);
  }
  if (problems.length) throw new TokenBuildError(problems);

  return { modifiers: loaded.modifiers, base, blocks, namespaces };
}

/**
 * Print every token of a collection with one output's serializers, in code-point order. Returns
 * [key, type, text] triples; every token that cannot be printed becomes a problem, never a gap.
 * `printRef(value)` prints a whole-token alias; it may throw a string, like a serializer.
 */
function printAll(tokens, ns, scope, serialize, printRef, problems) {
  const out = [];
  for (const key of [...tokens.keys()].sort(byCodePoint)) {
    const token = tokens.get(key);
    const type = typeOf(key, ns);
    if (!type) {
      problems.push(
        `${scope}: ${key} has no $type, on itself, a parent group, or a referenced token`,
      );
      continue;
    }
    if (!(type in serialize)) {
      problems.push(`${scope}: ${key} has $type "${type}", which this build cannot print`);
      continue;
    }
    try {
      if (typeof token.value === 'string' && REFERENCE.test(token.value)) {
        const target = REFERENCE.exec(token.value)[1];
        const targetType = typeOf(target, ns);
        if (targetType !== type) {
          problems.push(
            `${scope}: ${key} is a ${type} but references {${target}}, a ${targetType ?? 'token with no type'}`,
          );
          continue;
        }
        out.push([key, type, printRef(token.value)]);
        continue;
      }
      out.push([key, type, serialize[type](token.value)]);
    } catch (reason) {
      if (typeof reason !== 'string') throw reason;
      problems.push(
        `${scope}: ${key} (${type}) has an unsupported value ${JSON.stringify(token.value)}: ${reason}`,
      );
    }
  }
  return out;
}

// ---- CSS --------------------------------------------------------------------------------------

/**
 * Build the stylesheet text. Throws TokenBuildError listing every problem found, so one run reports
 * all of them rather than the first.
 */
export function buildTokensCss({ resolverPath, tokenPrefix, dataPrefix }) {
  const problems = [];
  for (const [k, v] of Object.entries({ tokenPrefix, dataPrefix })) {
    if (typeof v !== 'string' || !/^[a-z][a-z0-9]*$/.test(v))
      problems.push(`config: ${k} ${JSON.stringify(v)} is not a usable prefix`);
  }

  const cssName = (key) => `--${tokenPrefix}-${key.split('.').join('-')}`;

  // Rule 8: two paths that print the same property name. Across every collection, because a set
  // token and a theme token can both land on :root.
  const checkNames = (base, blocks) => {
    const owners = new Map();
    const claim = (key, scope) => {
      const name = cssName(key);
      const prior = owners.get(name);
      if (prior && prior.key !== key)
        problems.push(
          `${name} would be printed by both ${prior.key} (${prior.scope}) and ${key} (${scope})`,
        );
      else if (!prior) owners.set(name, { key, scope });
    };
    for (const key of base.keys()) claim(key, 'sets');
    for (const b of blocks)
      for (const key of b.tokens.keys()) claim(key, `${b.modifier}/${b.context}`);
  };

  const { base, blocks, namespaces } = resolveTokens(resolverPath, problems, checkNames);

  const ref = (value) => cssName(REFERENCE.exec(value)[1]);
  const serialize = serializers((value) => `var(${ref(value)})`);

  const declare = (tokens, ns, scope) =>
    printAll(tokens, ns, scope, serialize, (value) => `var(${ref(value)})`, problems).map(
      ([key, , text]) => `  ${cssName(key)}: ${text};`,
    );

  // Set tokens are typed against the first namespace; they are identical in every namespace.
  const rootLines = declare(base, namespaces[0].tokens, 'sets');
  const blockTexts = [];
  // The default context comes first: `:root` and an attribute selector have the same specificity,
  // so a later rule wins, and an explicit non-default attribute on the root has to beat `:root`.
  const ordered = [...blocks].sort(
    (a, b) =>
      byCodePoint(a.modifier, b.modifier) ||
      Number(b.isDefault) - Number(a.isDefault) ||
      byCodePoint(a.context, b.context),
  );
  for (const b of ordered) {
    const ns = namespaces.find((n) => n.label === `${b.modifier}/${b.context}`).tokens;
    const lines = declare(b.tokens, ns, `${b.modifier}/${b.context}`);
    const attr = `[data-${dataPrefix}-${b.modifier}='${b.context}']`;
    const selector = b.isDefault ? `:root,\n${attr}` : attr;
    blockTexts.push(`${selector} {\n${lines.join('\n')}\n}\n`);
  }
  if (problems.length) throw new TokenBuildError(problems);

  const header =
    '/*\n' +
    ' * Generated by packages/tokens/scripts/build.mjs from tokens/tokens.resolver.json.\n' +
    ' * Do not edit: change the token sources and run `pnpm build`.\n' +
    ' */\n';
  const css = [header, `:root {\n${rootLines.join('\n')}\n}\n`, ...blockTexts].join('\n');
  return {
    css,
    counts: {
      root: rootLines.length,
      ...Object.fromEntries(blocks.map((b) => [`${b.modifier}/${b.context}`, b.tokens.size])),
    },
  };
}

// ---- Dart -------------------------------------------------------------------------------------

// Reserved words cannot be identifiers at all; `await` and `yield` are reserved inside async and
// generator bodies, and are refused too so a member never reads differently by context.
const DART_RESERVED = new Set([
  'assert',
  'await',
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
  'yield',
]);
// Every class inherits these from Object; a static member by the same name does not compile.
const OBJECT_MEMBERS = ['hashCode', 'noSuchMethod', 'runtimeType', 'toString'];
const IDENTIFIER = /^[A-Za-z][A-Za-z0-9]*$/;

const words = (segments) => segments.flatMap((s) => s.split(/[-_]+/)).filter(Boolean);
const upperFirst = (w) => w.charAt(0).toUpperCase() + w.slice(1);
const lowerFirst = (w) => w.charAt(0).toLowerCase() + w.slice(1);
const camel = (segments) =>
  words(segments)
    .map((w, i) => (i === 0 ? lowerFirst(w) : upperFirst(w)))
    .join('');
/** PascalCase of path segments: the class prefix from a name, a class name from a collection. */
export const pascal = (segments) => words(segments).map(upperFirst).join('');

/**
 * The member name of a token: camelCase of its path below the collection. A name that would start
 * with a digit takes the first letter of the collection key: spacing.16 -> s16, radius.12 -> r12.
 */
export function dartMemberName(path) {
  const [collection, ...rest] = path;
  const name = camel(rest);
  return /^[0-9]/.test(name) ? lowerFirst(collection.charAt(0)) + name : name;
}

/**
 * The Dart package name for a design-system name: `<name>_tokens`, hyphens as underscores. The
 * widget package (ADR 0015) passes `ui` as the suffix and gets `<name>_ui` by the same rule.
 */
export function dartPackageName(name, suffix = 'tokens') {
  const pkg = `${String(name).replace(/-/g, '_')}_${suffix}`;
  return /^[a-z][a-z0-9_]*$/.test(pkg) && !DART_RESERVED.has(pkg) ? pkg : null;
}

/** A double literal: 16 -> 16.0, 0.05 -> 0.05. */
const dartDouble = (n) => (Number.isInteger(n) && Math.abs(n) < 1e21 ? `${n}.0` : String(n));
const dartString = (s) => `'${s.replace(/[\\'$]/g, '\\$&')}'`;
const hex2 = (n) => n.toString(16).padStart(2, '0').toUpperCase();

const DART_TYPES = {
  color: 'Color',
  dimension: 'double',
  number: 'double',
  fontWeight: 'FontWeight',
  fontFamily: 'String',
  duration: 'Duration',
  shadow: 'List<BoxShadow>',
};

/**
 * Serializers per $type, to a Dart constant expression. `ref` turns a `{a.b}` string inside a
 * composite value into the expression of the token it names. Each throws a plain string describing
 * the shape it cannot print, so a value Flutter cannot express fails the build instead of vanishing.
 */
function dartSerializers(ref) {
  const sub = (value, serialize) =>
    typeof value === 'string' && REFERENCE.test(value) ? ref(value) : serialize(value);

  const px = (v) => {
    if (!isObj(v) || !isNum(v.value) || v.unit !== 'px' || Object.keys(v).length !== 2) {
      throw 'expected { value: <number>, unit: "px" } (1 px is 1 logical pixel; no other unit has a Dart equivalent)';
    }
    return dartDouble(v.value);
  };

  const color = (v) => {
    const { channels, alpha } = parseColor(v);
    if (!channels.every((c) => Number.isInteger(c) && c >= 0 && c <= 255)) {
      throw 'colour components must be from 0 to 1';
    }
    return `Color(0x${[Math.round(alpha * 255), ...channels].map(hex2).join('')})`;
  };

  const shadowLayer = (layer) => {
    const keys = ['blur', 'color', 'inset', 'offsetX', 'offsetY', 'spread'];
    if (!isObj(layer) || Object.keys(layer).some((k) => !keys.includes(k))) {
      throw 'expected shadow layer { color, offsetX, offsetY, blur, spread, inset? }';
    }
    for (const k of ['color', 'offsetX', 'offsetY', 'blur', 'spread']) {
      if (layer[k] === undefined) throw `shadow layer is missing ${k}`;
    }
    if (layer.inset !== undefined && typeof layer.inset !== 'boolean')
      throw 'shadow inset must be a boolean';
    if (layer.inset) throw 'an inset shadow layer has no Flutter BoxShadow equivalent';
    const [x, y, blur, spread] = ['offsetX', 'offsetY', 'blur', 'spread'].map((k) =>
      sub(layer[k], px),
    );
    return (
      `BoxShadow(color: ${sub(layer.color, color)}, offset: Offset(${x}, ${y}), ` +
      `blurRadius: ${blur}, spreadRadius: ${spread})`
    );
  };

  return {
    color,
    dimension: px,
    number: (v) => {
      if (!isNum(v)) throw 'expected a number';
      return dartDouble(v);
    },
    fontWeight: (v) => {
      if (!isNum(v) || v < 1 || v > 1000) throw 'expected a number from 1 to 1000';
      if (!(Number.isInteger(v / 100) && v >= 100 && v <= 900))
        throw 'Flutter names only FontWeight.w100 to w900, in steps of 100';
      return `FontWeight.w${v}`;
    },
    fontFamily: (v) => {
      const names = typeof v === 'string' ? [v] : v;
      if (
        !Array.isArray(names) ||
        names.length === 0 ||
        !names.every((n) => typeof n === 'string' && n)
      ) {
        throw 'expected a family name or a non-empty array of family names';
      }
      return dartString(names[0]);
    },
    duration: (v) => {
      if (!isObj(v) || !isNum(v.value) || !['ms', 's'].includes(v.unit)) {
        throw 'expected { value: <number>, unit: "ms" | "s" }';
      }
      if (Object.keys(v).length !== 2) throw 'expected { value: <number>, unit: "ms" | "s" }';
      let ms = v.unit === 's' ? v.value * 1000 : v.value;
      if (Math.abs(ms - Math.round(ms)) < 1e-9) ms = Math.round(ms);
      if (!Number.isInteger(ms)) throw 'a Duration is emitted in whole milliseconds';
      return `Duration(milliseconds: ${ms})`;
    },
    shadow: (v) => {
      const layers = Array.isArray(v) ? v : [v];
      if (layers.length === 0) throw 'expected a shadow layer or a non-empty array of layers';
      const items = layers.map((l) =>
        typeof l === 'string' && REFERENCE.test(l) ? `...${ref(l)}` : shadowLayer(l),
      );
      // One layer per line, at the indentation of a class member.
      return `<BoxShadow>[\n${items.map((i) => `    ${i},`).join('\n')}\n  ]`;
    },
  };
}

/**
 * Build the Dart package's generated files, as `{ files: { 'lib/…': text }, packageName, counts }`.
 * Throws TokenBuildError listing every problem found.
 */
export function buildTokensDart({ resolverPath, name }) {
  const problems = [];
  const packageName = dartPackageName(name);
  const prefix = typeof name === 'string' ? pascal([name]) : '';
  if (!packageName || !/^[A-Z][A-Za-z0-9]*$/.test(prefix)) {
    problems.push(
      `config: name ${JSON.stringify(name)} cannot become a Dart package name (<name>_tokens, ` +
        'lowercase letters, digits and underscores) and a class prefix',
    );
  }
  const colorsClass = `${prefix}Colors`;
  const primitivesClass = `_${prefix}Primitives`;
  const PRIMITIVES = Symbol('primitives');

  // Names are assigned before any value is printed, so every collision is reported in one run.
  const exprOf = new Map(); // set token key -> `Class.member`
  const groups = new Map(); // collection key | PRIMITIVES -> { className, members: Map(name -> key) }
  const roles = new Map(); // role key -> field name
  let themeModifier = null;

  const claim = (members, member, key, scope, reserved = []) => {
    if (!IDENTIFIER.test(member)) {
      problems.push(`dart: ${scope}: ${key} gives "${member}", which is not a Dart identifier`);
      return false;
    }
    if (DART_RESERVED.has(member) || OBJECT_MEMBERS.includes(member) || reserved.includes(member)) {
      problems.push(`dart: ${scope}: ${key} gives "${member}", which is a reserved name`);
      return false;
    }
    const prior = members.get(member);
    if (prior !== undefined && prior !== key) {
      problems.push(`dart: ${scope}: ${prior} and ${key} would both be named "${member}"`);
      return false;
    }
    members.set(member, key);
    return true;
  };

  const checkNames = (base, blocks) => {
    const ns = new Map([...base, ...(blocks[0]?.tokens ?? [])]);
    for (const key of [...base.keys()].sort(byCodePoint)) {
      const { path } = base.get(key);
      if (path.length < 2) {
        problems.push(`dart: sets: ${key} is not inside a collection, so it has no member name`);
        continue;
      }
      // Types are checked when values are printed; an alias whose target is missing types as
      // undefined here and is reported by the reference checks.
      const type = typeOf(key, ns);
      const isPrimitive = type === 'color';
      const groupKey = isPrimitive ? PRIMITIVES : path[0];
      if (!groups.has(groupKey)) {
        groups.set(groupKey, {
          className: isPrimitive ? primitivesClass : `${prefix}${pascal([path[0]])}`,
          members: new Map(),
        });
      }
      const group = groups.get(groupKey);
      const member = dartMemberName(path);
      if (claim(group.members, member, key, group.className))
        exprOf.set(key, `${group.className}.${member}`);
    }

    // Class names: two collections, or a collection and the colour classes, must not meet.
    const classes = new Map([
      [colorsClass, 'the colour roles'],
      [primitivesClass, 'the colour primitives'],
    ]);
    for (const [groupKey, { className }] of groups) {
      if (groupKey === PRIMITIVES) continue;
      if (!/^[A-Z][A-Za-z0-9]*$/.test(className)) {
        problems.push(`dart: collection ${groupKey} gives "${className}", not a Dart class name`);
      } else if (classes.has(className)) {
        problems.push(
          `dart: collection ${groupKey} and ${classes.get(className)} would both be class ${className}`,
        );
      } else classes.set(className, `collection ${groupKey}`);
    }

    // ADR 0013, rule 5: the one modifier is the theme, and it switches colour roles only.
    const modifierNames = [...new Set(blocks.map((b) => b.modifier))];
    if (modifierNames.length > 1) {
      problems.push(
        `dart: the Dart output supports one modifier, the colour theme; found ${modifierNames.join(', ')}`,
      );
      return;
    }
    if (modifierNames.length === 0) return;
    themeModifier = modifierNames[0];
    const contexts = blocks.map((b) => camel([b.context]));
    const reserved = ['copyWith', 'fallback', 'lerp', 'type', ...contexts];
    const fields = new Map();
    for (const ctx of contexts) {
      if (!IDENTIFIER.test(ctx) || DART_RESERVED.has(ctx) || OBJECT_MEMBERS.includes(ctx))
        problems.push(`dart: ${themeModifier} context "${ctx}" is not a usable Dart name`);
    }
    if (new Set(contexts).size !== contexts.length)
      problems.push(`dart: two ${themeModifier} contexts would have the same Dart name`);
    for (const key of [...blocks[0].tokens.keys()].sort(byCodePoint)) {
      const { path } = blocks[0].tokens.get(key);
      if (path.length < 2) {
        problems.push(`dart: ${themeModifier}: ${key} is not inside a collection`);
        continue;
      }
      const field = dartMemberName(path);
      if (claim(fields, field, key, colorsClass, reserved)) roles.set(key, field);
    }
  };

  const { base, blocks, namespaces } = resolveTokens(resolverPath, problems, checkNames);
  if (problems.length) throw new TokenBuildError(problems);

  // A reference from a set token: always to another set token, because a constant cannot depend on
  // the theme.
  const setRef = (value) => {
    const target = REFERENCE.exec(value)[1];
    if (!exprOf.has(target))
      throw `{${target}} is a ${themeModifier} role, and a Dart constant cannot depend on the theme`;
    return exprOf.get(target);
  };
  const serializeSet = dartSerializers(setRef);

  // ---- set tokens: public collection classes and the private primitives ----
  const setNs = namespaces[0].tokens;
  const printed = new Map(); // key -> { type, text }
  for (const [key, type, text] of printAll(base, setNs, 'sets', serializeSet, setRef, problems))
    printed.set(key, { type, text });

  // ---- roles: one instance per context ----
  const instances = []; // { context, isDefault, values: Map(field -> expr) }
  for (const b of blocks) {
    const ns = namespaces.find((n) => n.label === `${b.modifier}/${b.context}`).tokens;
    const scope = `${b.modifier}/${b.context}`;
    for (const key of b.tokens.keys()) {
      const type = typeOf(key, ns);
      if (type !== undefined && type !== 'color')
        problems.push(
          `dart: ${scope}: ${key} is a ${type}; only colour roles can vary by theme in Dart`,
        );
    }
    // A role that aliases another role resolves, within its context, to what that role prints.
    const roleRef = (value) => {
      let target = REFERENCE.exec(value)[1];
      while (b.tokens.has(target)) {
        const v = b.tokens.get(target).value;
        if (!(typeof v === 'string' && REFERENCE.test(v))) return serializeSet.color(v);
        target = REFERENCE.exec(v)[1];
      }
      return setRef(`{${target}}`);
    };
    const values = new Map();
    for (const [key, , text] of printAll(
      b.tokens,
      ns,
      scope,
      dartSerializers(roleRef),
      roleRef,
      problems,
    ))
      values.set(roles.get(key), text);
    instances.push({ context: b.context, isDefault: b.isDefault, values });
  }
  if (problems.length) throw new TokenBuildError(problems);

  // ---- text ----
  const out = [
    '// GENERATED by packages/tokens/scripts/build.mjs from tokens/tokens.resolver.json — do not edit.',
    '// Change the token sources and run `pnpm build`.',
    '',
    "import 'package:flutter/widgets.dart';",
    // Material lives in its own package since Flutter 3.47, with its own ThemeExtension; an
    // extension of the SDK's deprecated copy would not be accepted by material_ui's ThemeData.
    "import 'package:material_ui/material_ui.dart' show ThemeExtension;",
    '',
  ];
  const doc = (key) => `  /// \`${key}\`.`;

  if (themeModifier) {
    const fields = [...roles.values()].sort(byCodePoint);
    const fieldKey = new Map([...roles].map(([k, f]) => [f, k]));
    const self = (f) => (f === 'other' || f === 't' ? `this.${f}` : f);
    const ordered = [...instances].sort(
      (a, b) => Number(b.isDefault) - Number(a.isDefault) || byCodePoint(a.context, b.context),
    );
    const def = instances.find((i) => i.isDefault);
    out.push(
      `/// Semantic colour roles, one instance per \`${themeModifier}\` context. Switching theme is`,
      '/// switching instance. Register one with `ThemeData(extensions: [...])`.',
      '@immutable',
      `class ${colorsClass} extends ThemeExtension<${colorsClass}> {`,
      `  const ${colorsClass}({`,
      ...fields.map((f) => `    required this.${f},`),
      '  });',
      '',
    );
    for (const f of fields) out.push(doc(fieldKey.get(f)), `  final Color ${f};`, '');
    for (const inst of ordered) {
      out.push(
        `  /// The \`${inst.context}\` context of \`${themeModifier}\`.`,
        `  static const ${colorsClass} ${camel([inst.context])} = ${colorsClass}(`,
        ...fields.map((f) => `    ${f}: ${inst.values.get(f)},`),
        '  );',
        '',
      );
    }
    out.push(
      `  /// The resolver's default \`${themeModifier}\` context, \`${def.context}\`.`,
      `  static const ${colorsClass} fallback = ${camel([def.context])};`,
      '',
      '  @override',
      `  ${colorsClass} copyWith({`,
      ...fields.map((f) => `    Color? ${f},`),
      '  }) {',
      `    return ${colorsClass}(`,
      ...fields.map((f) => `      ${f}: ${f} ?? this.${f},`),
      '    );',
      '  }',
      '',
      '  @override',
      `  ${colorsClass} lerp(${colorsClass}? other, double t) {`,
      `    if (other is! ${colorsClass}) return this;`,
      `    return ${colorsClass}(`,
      ...fields.map((f) => `      ${f}: Color.lerp(${self(f)}, other.${f}, t)!,`),
      '    );',
      '  }',
      '}',
      '',
    );
  }

  const emitGroup = (group, header) => {
    out.push(...header, `abstract final class ${group.className} {`);
    const members = [...group.members].sort((a, b) => byCodePoint(a[1], b[1]));
    members.forEach(([member, key], i) => {
      const { type, text } = printed.get(key);
      if (i > 0) out.push('');
      out.push(doc(key), `  static const ${DART_TYPES[type]} ${member} = ${text};`);
    });
    out.push('}', '');
  };

  const collectionKeys = [...groups.keys()].filter((k) => k !== PRIMITIVES).sort(byCodePoint);
  for (const k of collectionKeys) emitGroup(groups.get(k), [`/// The \`${k}\` collection.`]);
  if (groups.has(PRIMITIVES)) {
    // A private primitive nothing references is unreachable from outside the library, so it is
    // dead code (and an analyzer warning); only the ones a role or a public member reaches are
    // emitted. Reachability is followed through primitive aliases.
    const primitives = groups.get(PRIMITIVES);
    const keyOf = new Map([...primitives.members]);
    const used = new Set();
    const scan = (text) => {
      for (const m of text.matchAll(new RegExp(`${primitivesClass}\\.([A-Za-z0-9]+)`, 'g'))) {
        if (used.has(m[1])) continue;
        used.add(m[1]);
        scan(printed.get(keyOf.get(m[1])).text);
      }
    };
    for (const inst of instances) for (const text of inst.values.values()) scan(text);
    for (const k of collectionKeys)
      for (const key of groups.get(k).members.values()) scan(printed.get(key).text);
    for (const member of [...primitives.members.keys()])
      if (!used.has(member)) primitives.members.delete(member);
  }
  if (groups.get(PRIMITIVES)?.members.size) {
    emitGroup(groups.get(PRIMITIVES), [
      '// Colour primitives. Private to this library on purpose (ADR 0013, rule 3): UI code reads',
      `// the roles in [${colorsClass}], which reference these.`,
    ]);
  }

  const entry = [
    '// GENERATED by packages/tokens/scripts/build.mjs from tokens/tokens.resolver.json — do not edit.',
    '',
    '/// Design tokens for Flutter UI components: the semantic colour roles and every collection',
    '/// that is not colour.',
    'library;',
    '',
    "export 'src/tokens.g.dart';",
    '',
  ];

  const counts = { roles: roles.size, primitives: groups.get(PRIMITIVES)?.members.size ?? 0 };
  for (const k of collectionKeys) counts[groups.get(k).className] = groups.get(k).members.size;

  // The public Dart name of every token a consumer can reach, for other generators (the widget style
  // tests, ADR 0015 rule 6) so they never re-derive a name. A role is a field of the colours class,
  // read from an instance; a set token is a static constant. Primitives are private and absent.
  // `themes` are the instances of the colours class, in resolver order.
  const symbols = {
    colorsClass,
    themes: instances.map((i) => camel([i.context])),
    roles: {},
    constants: {},
  };
  for (const key of [...roles.keys()].sort(byCodePoint)) symbols.roles[key] = roles.get(key);
  for (const key of [...exprOf.keys()].sort(byCodePoint)) {
    if (!exprOf.get(key).startsWith(`${primitivesClass}.`))
      symbols.constants[key] = exprOf.get(key);
  }
  return {
    packageName,
    files: {
      [`lib/${packageName}.dart`]: entry.join('\n'),
      'lib/src/tokens.g.dart': out.join('\n').replace(/\n+$/, '\n'),
    },
    counts,
    symbols,
  };
}

/** Every `.dart` file under lib/, as package-relative paths with forward slashes. */
function dartFilesIn(dir) {
  const lib = join(dir, 'lib');
  if (!existsSync(lib)) return [];
  const found = [];
  const walk = (d, rel) => {
    for (const e of readdirSync(d, { withFileTypes: true }).sort((a, b) =>
      byCodePoint(a.name, b.name),
    )) {
      if (e.isDirectory()) walk(join(d, e.name), `${rel}${e.name}/`);
      else if (e.name.endsWith('.dart')) found.push(`${rel}${e.name}`);
    }
  };
  walk(lib, 'lib/');
  return found;
}

/**
 * ADR 0013, rule 2: the committed package must be exactly what this build generates. Returns the
 * differences; an empty list means in sync. The package name in pubspec.yaml is checked too, so a
 * rename that missed the package fails here.
 */
export function checkDartPackage(dir, { files, packageName }) {
  const problems = [];
  for (const [rel, text] of Object.entries(files)) {
    const file = join(dir, rel);
    if (!existsSync(file)) problems.push(`${rel} is missing`);
    else if (readFileSync(file, 'utf8') !== text) problems.push(`${rel} differs from the build`);
  }
  for (const rel of dartFilesIn(dir))
    if (!(rel in files)) problems.push(`${rel} is not generated by the build`);
  const pubspec = join(dir, 'pubspec.yaml');
  const nameLine = existsSync(pubspec)
    ? /^name:\s*(\S+)\s*$/m.exec(readFileSync(pubspec, 'utf8'))
    : null;
  if (!nameLine) problems.push('pubspec.yaml is missing or has no name');
  else if (nameLine[1] !== packageName)
    problems.push(`pubspec.yaml names the package ${nameLine[1]}, expected ${packageName}`);
  return problems;
}

function writeDartPackage(dir, { files }) {
  // A generated file the build no longer produces (a renamed package) is removed, never left behind.
  for (const rel of dartFilesIn(dir)) if (!(rel in files)) rmSync(join(dir, rel));
  for (const [rel, text] of Object.entries(files)) {
    mkdirSync(dirname(join(dir, rel)), { recursive: true });
    writeFileSync(join(dir, rel), text);
  }
}

// ---- CLI --------------------------------------------------------------------------------------

function parseArgs(argv) {
  const opts = { ...DEFAULTS, check: false };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--check') {
      opts.check = true;
      continue;
    }
    const flag = argv[i].replace(/^--/, '');
    if (!(flag in DEFAULTS) || argv[i + 1] === undefined)
      throw new TokenBuildError([`unknown or incomplete argument ${argv[i]}`]);
    opts[flag] = resolve(argv[++i]);
  }
  return opts;
}

function main() {
  try {
    const opts = parseArgs(process.argv.slice(2));
    const configProblems = [];
    const config = readJson(opts.config, configProblems);
    if (!config) throw new TokenBuildError(configProblems);
    const { css, counts } = buildTokensCss({
      resolverPath: opts.resolver,
      tokenPrefix: config.tokenPrefix,
      dataPrefix: config.dataPrefix,
    });
    const dart = buildTokensDart({ resolverPath: opts.resolver, name: config.name });

    if (opts.check) {
      const drift = checkDartPackage(opts.dartOut, dart);
      if (drift.length) {
        console.error(
          `The committed Dart package is out of date (${drift.length} problem(s)):\n  ` +
            `${drift.join('\n  ')}\nRun \`pnpm build\` and commit the result.`,
        );
        process.exitCode = 1;
        return;
      }
      console.log(`Dart package ${dart.packageName} matches the token sources.`);
      return;
    }

    // Both outputs are built before either is written, so a failure leaves neither half-updated.
    mkdirSync(dirname(opts.out), { recursive: true });
    writeFileSync(opts.out, css);
    writeDartPackage(opts.dartOut, dart);
    const summary = Object.entries(counts)
      .map(([k, v]) => `${k} ${v}`)
      .join(', ');
    console.log(`tokens.css written: ${summary}.`);
    const dartSummary = Object.entries(dart.counts)
      .map(([k, v]) => `${k} ${v}`)
      .join(', ');
    console.log(`Dart package ${dart.packageName} written: ${dartSummary}.`);
  } catch (error) {
    if (!(error instanceof TokenBuildError)) throw error;
    console.error(
      `Token build failed (${error.problems.length} problem(s)):\n  ${error.problems.join('\n  ')}`,
    );
    process.exitCode = 1;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) main();
