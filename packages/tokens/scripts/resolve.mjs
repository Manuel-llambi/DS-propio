/**
 * The token resolver (spec OQ2), shared by the token build (build.mjs) and any other workspace
 * package that needs the resolved token set, such as the MCP bundle script. Imported as
 * `@ds/tokens/resolve`.
 *
 * It loads tokens/tokens.resolver.json and every source it names, flattens each into
 * `path -> token`, merges the sets and each modifier context, and checks everything that does not
 * depend on the output format: paths declared twice, contexts of one modifier that declare different
 * paths, a path in both a set and a context, references to nothing, and reference cycles. It also
 * holds what both outputs share to print a value: the colour parser, the CSS value serializers
 * (what tokens.css prints), the alias-aware $type lookup and the per-collection printer.
 *
 * Extracted from build.mjs without changing behaviour: tokens.css and the Dart package it builds are
 * byte-identical before and after. Plain Node, node: builtins only.
 */

import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

export class TokenBuildError extends Error {
  constructor(problems) {
    super(problems.join('\n'));
    this.problems = problems;
  }
}

/** Code-point comparison. Never localeCompare: its order depends on the machine's locale. */
export const byCodePoint = (a, b) => (a < b ? -1 : a > b ? 1 : 0);

// A segment becomes part of a custom-property name, so it is held to what is safe unescaped there.
const SEGMENT = /^[A-Za-z0-9_-]+$/;
export const REFERENCE = /^\{([^{}]+)\}$/;

// ---- loading ----------------------------------------------------------------------------------

export function readJson(file, problems) {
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
export const isNum = (n) => typeof n === 'number' && Number.isFinite(n);
export const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);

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
export function parseColor(v) {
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
 * The fields of a `typography` token (ADR 0021), in the order both outputs print them: the DTCG
 * field, the CSS property it becomes, and the $type the primitive it aliases must have.
 */
export const TYPOGRAPHY_FIELDS = [
  { field: 'fontFamily', property: 'font-family', type: 'fontFamily' },
  { field: 'fontSize', property: 'font-size', type: 'dimension' },
  { field: 'lineHeight', property: 'line-height', type: 'dimension' },
  { field: 'fontWeight', property: 'font-weight', type: 'fontWeight' },
];

/**
 * Validate a `typography` value and return its references in TYPOGRAPHY_FIELDS order, as
 * `[{ field, property, type, reference }]`. ADR 0021, rules 1–3 and 8: exactly the four fields, each
 * an alias (`{a.b}`) of a primitive — a role never holds a value of its own, and never a colour.
 * Throws a plain string, like a serializer.
 */
export function typographyFields(v) {
  const names = TYPOGRAPHY_FIELDS.map((f) => f.field);
  if (!isObj(v)) throw `expected a typography object { ${names.join(', ')} }`;
  const extra = Object.keys(v)
    .filter((k) => !names.includes(k))
    .sort(byCodePoint);
  if (extra.length)
    throw `typography takes only ${names.join(', ')}; remove ${extra.join(', ')} (a role carries no colour or other field, ADR 0021)`;
  return TYPOGRAPHY_FIELDS.map((f) => {
    const reference = v[f.field];
    if (reference === undefined) throw `typography is missing ${f.field}`;
    if (typeof reference !== 'string' || !REFERENCE.test(reference))
      throw `typography ${f.field} must be an alias of a primitive, such as {${f.property}.<step>}, not ${JSON.stringify(reference)} (ADR 0021, rule 2)`;
    return { ...f, reference };
  });
}

/**
 * Serializers per $type. Each returns a CSS string, or throws a plain string describing the shape it
 * cannot print. `ref` turns a `{a.b}` string into var(); composite fields accept references too.
 * `typography` is the exception: it returns `[property, text]` pairs, one custom property per field
 * (ADR 0021, rule 6), because no single CSS value holds a role except the `font` shorthand, which
 * also resets properties a role does not name.
 */
export function cssSerializers(ref) {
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
    typography: (v) => typographyFields(v).map((f) => [f.property, ref(f.reference)]),
  };
}

/** Every `{a.b}` reference anywhere inside a value. */
export function referencesIn(value) {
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
export function typeOf(key, ns, seen = new Set()) {
  const token = ns.get(key);
  if (!token) return undefined;
  if (token.type) return token.type;
  const m = typeof token.value === 'string' && REFERENCE.exec(token.value);
  if (!m || seen.has(key)) return undefined;
  seen.add(key);
  return typeOf(m[1], ns, seen);
}

/**
 * ADR 0021, rules 2 and 8, checked once for both outputs: a `typography` token is never an alias of
 * a whole role, holds exactly its four fields, and each field aliases a token of the field's $type
 * (a font family, a dimension, a font weight). A target that does not exist is left to the reference
 * check. A set token is seen in every namespace and reported once.
 */
function checkTypography(namespaces, problems) {
  const found = new Set();
  for (const ns of namespaces) {
    for (const key of [...ns.tokens.keys()].sort(byCodePoint)) {
      const token = ns.tokens.get(key);
      if (typeOf(key, ns.tokens) !== 'typography') continue;
      const report = (problem) => {
        const text = `${key}: ${problem}`;
        if (found.has(text)) return;
        found.add(text);
        problems.push(text);
      };
      if (typeof token.value === 'string' && REFERENCE.test(token.value)) {
        report(
          'a typography role cannot alias another token; alias each field to a primitive (ADR 0021, rule 2)',
        );
        continue;
      }
      let fields;
      try {
        fields = typographyFields(token.value);
      } catch (reason) {
        if (typeof reason !== 'string') throw reason;
        report(reason);
        continue;
      }
      for (const { field, type, reference } of fields) {
        const target = REFERENCE.exec(reference)[1];
        if (!ns.tokens.has(target)) continue;
        const targetType = typeOf(target, ns.tokens);
        if (targetType !== type)
          report(
            `typography ${field} references {${target}}, a ${targetType ?? 'token with no type'}; it must be a ${type}`,
          );
      }
    }
  }
}

/**
 * Load the resolver and check everything that does not depend on the output format: paths declared
 * twice, contexts of one modifier that declare different paths, a path in both a set and a context,
 * references to nothing, and cycles. `checkNames(base, blocks)` runs before the reference checks, so
 * an output's own name collisions are reported in the same run. Throws TokenBuildError.
 *
 * Returns `{ modifiers, base, blocks, namespaces }`: `base` is the merged sets as `path -> token`
 * (`token` is `{ path, value, type, source }`); `blocks` is one `{ modifier, context, isDefault,
 * tokens }` per modifier context; `namespaces` is one `{ label, tokens }` per context (the sets plus
 * that context, labelled `<modifier>/<context>`), or one labelled `sets` when there is no modifier.
 * A reference is followed inside one namespace.
 */
export function resolveTokens(resolverPath, problems = [], checkNames = () => {}) {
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
  checkTypography(namespaces, problems);
  if (problems.length) throw new TokenBuildError(problems);

  return { modifiers: loaded.modifiers, base, blocks, namespaces };
}

/**
 * Print every token of a collection with one output's serializers, in code-point order. Returns
 * [key, type, text] triples; every token that cannot be printed becomes a problem, never a gap.
 * `printRef(value)` prints a whole-token alias; it may throw a string, like a serializer.
 */
export function printAll(tokens, ns, scope, serialize, printRef, problems) {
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
