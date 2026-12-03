#!/usr/bin/env node
/**
 * `pnpm build` (in @<scope>/tokens) — compile the DTCG token sources into build/tokens.css.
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
 * Plain Node, node: builtins only. Output is deterministic: names are sorted by code point, and
 * nothing machine-specific (paths, time) is written.
 */

import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const PACKAGE_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const REPO_ROOT = resolve(PACKAGE_ROOT, '..', '..');

export const DEFAULTS = {
  resolver: join(PACKAGE_ROOT, 'tokens', 'tokens.resolver.json'),
  config: join(REPO_ROOT, 'ds.config.json'),
  out: join(PACKAGE_ROOT, 'build', 'tokens.css'),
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

// ---- build ------------------------------------------------------------------------------------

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
  const loaded = loadResolver(resolverPath, problems);
  if (!loaded || problems.length) throw new TokenBuildError(problems);

  const cssName = (key) => `--${tokenPrefix}-${key.split('.').join('-')}`;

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

  // Rule 8: two paths that print the same property name. Across every collection, because a set
  // token and a theme token can both land on :root.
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

  // Types: a token's own or inherited $type, or, for a pure alias, the type of what it points at.
  const typeOf = (key, ns, seen = new Set()) => {
    const token = ns.get(key);
    if (token.type) return token.type;
    const m = typeof token.value === 'string' && REFERENCE.exec(token.value);
    if (!m || seen.has(key)) return undefined;
    seen.add(key);
    return typeOf(m[1], ns, seen);
  };

  const ref = (value) => cssName(REFERENCE.exec(value)[1]);
  const serialize = serializers((value) => `var(${ref(value)})`);

  const declare = (tokens, ns, scope) => {
    const lines = [];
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
      if (typeof token.value === 'string' && REFERENCE.test(token.value)) {
        const target = REFERENCE.exec(token.value)[1];
        const targetType = typeOf(target, ns);
        if (targetType !== type) {
          problems.push(
            `${scope}: ${key} is a ${type} but references {${target}}, a ${targetType ?? 'token with no type'}`,
          );
          continue;
        }
        lines.push(`  ${cssName(key)}: var(${ref(token.value)});`);
        continue;
      }
      try {
        lines.push(`  ${cssName(key)}: ${serialize[type](token.value)};`);
      } catch (reason) {
        if (typeof reason !== 'string') throw reason;
        problems.push(
          `${scope}: ${key} (${type}) has an unsupported value ${JSON.stringify(token.value)}: ${reason}`,
        );
      }
    }
    return lines;
  };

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

// ---- CLI --------------------------------------------------------------------------------------

function parseArgs(argv) {
  const opts = { ...DEFAULTS };
  for (let i = 0; i < argv.length; i++) {
    const flag = argv[i].replace(/^--/, '');
    if (!(flag in opts) || argv[i + 1] === undefined)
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
    mkdirSync(dirname(opts.out), { recursive: true });
    writeFileSync(opts.out, css);
    const summary = Object.entries(counts)
      .map(([k, v]) => `${k} ${v}`)
      .join(', ');
    console.log(`tokens.css written: ${summary}.`);
  } catch (error) {
    if (!(error instanceof TokenBuildError)) throw error;
    console.error(
      `Token build failed (${error.problems.length} problem(s)):\n  ${error.problems.join('\n  ')}`,
    );
    process.exitCode = 1;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) main();
