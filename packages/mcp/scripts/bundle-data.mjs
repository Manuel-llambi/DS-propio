#!/usr/bin/env node
/**
 * `pnpm mcp-data` — write the MCP server's data bundle, packages/mcp/src/generated/ds-data.json.
 * `pnpm mcp-data:check` — fail if the committed bundle differs from what this script would write.
 *
 * The server answers only from this bundle, so the deployed function never reads a file outside
 * packages/mcp/ (ADR 0018, rule 3). Every key comes from an artifact the repo already generates or
 * authors and checks; this script copies and resolves, it extracts nothing of its own:
 *
 *   config      ds.config.json: name, scope, tokenPrefix, dataPrefix
 *   catalogue   packages/react/prop-catalogue.json and every <Name>.props.json it lists
 *   styles      every packages/react/src/<entry>/<Name>.style.json, without order and specificity
 *   tokens      packages/tokens/tokens/, through the resolver @ds/tokens/resolve exports (OQ2)
 *   figma       .figma/manifest.json and .figma/maps/components.json, .figma/maps/tokens.json
 *   guidelines  docs/design/*.md and docs/ADR/*.md, raw, with the header lines the index scripts
 *               read, through their own readers (OQ10)
 *
 * WHAT IT CATCHES. A change to any served artifact that is not followed by `pnpm mcp-data` builds
 * and passes every other gate, and the deployed server goes on serving the old answer with full
 * authority. Vercel redeploys only when packages/mcp/ changes (OQ9), so without this check a stale
 * bundle would not even trigger a deploy.
 *
 * DETERMINISM. Sorted directory reads, code-point ordering, no timestamps and no machine paths.
 * Output is formatted with the repo's Prettier config, so the check compares bytes.
 */

import { existsSync, readFileSync, readdirSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import prettier from 'prettier';
import {
  REFERENCE,
  TokenBuildError,
  byCodePoint,
  cssSerializers,
  resolveTokens,
  typeOf,
} from '@ds/tokens/resolve';
import { readRecords as readAdrRecords } from '../../../scripts/adr-index.mjs';
import { readRecords as readDesignRecords } from '../../../scripts/design-index.mjs';

const PKG_DIR = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const REPO_ROOT = resolve(PKG_DIR, '..', '..');
const OUT_FILE = join(PKG_DIR, 'src', 'generated', 'ds-data.json');
const SCHEMA_VERSION = '1.0';

const TOKENS_DIR = 'packages/tokens/tokens';
const RESOLVER = `${TOKENS_DIR}/tokens.resolver.json`;
const CATALOGUE = 'packages/react/prop-catalogue.json';
const REACT_SRC = 'packages/react/src';

const check = process.argv.includes('--check');

const abs = (repoPath) => join(REPO_ROOT, ...repoPath.split('/'));
const rel = (p) => relative(REPO_ROOT, p).split('\\').join('/');
const readJson = (repoPath) => JSON.parse(readFileSync(abs(repoPath), 'utf8'));
const readText = (repoPath) => readFileSync(abs(repoPath), 'utf8').replace(/\r\n/g, '\n');
const sortedKeys = (obj) => Object.keys(obj).sort(byCodePoint);

// ---- config -----------------------------------------------------------------------------------

function bundleConfig() {
  const { name, scope, tokenPrefix, dataPrefix } = readJson('ds.config.json');
  return { name, scope, tokenPrefix, dataPrefix };
}

// ---- catalogue --------------------------------------------------------------------------------

function bundleCatalogue() {
  const index = readJson(CATALOGUE);
  const modules = {};
  for (const name of sortedKeys(index.modules)) {
    const { file } = index.modules[name];
    const props = readJson(file);
    if (props.module !== name) throw new Error(`${file}: module is ${props.module}, not ${name}`);
    modules[name] = {
      file,
      dir: file.slice(0, file.lastIndexOf('/')),
      components: props.components,
    };
  }
  // A module that exports no component (a hook, a helper) has no props file; it is still a module
  // of the library, recorded with what the catalogue knows about it: nothing but its name.
  for (const name of [...(index.modulesWithoutComponents ?? [])].sort(byCodePoint)) {
    modules[name] = { file: null, dir: `${REACT_SRC}/${name}`, components: {} };
  }
  return {
    schema: index._schema,
    source: Object.fromEntries(Object.entries(index.source).filter(([k]) => k !== '_doc')),
    modules,
  };
}

// ---- style contracts --------------------------------------------------------------------------

function bundleStyles() {
  const styles = {};
  for (const entry of readdirSync(abs(REACT_SRC), { withFileTypes: true })
    .filter((e) => e.isDirectory())
    .map((e) => e.name)
    .sort(byCodePoint)) {
    for (const file of readdirSync(abs(`${REACT_SRC}/${entry}`))
      .filter((f) => f.endsWith('.style.json'))
      .sort(byCodePoint)) {
      const path = `${REACT_SRC}/${entry}/${file}`;
      const contract = readJson(path);
      if (styles[contract.module])
        throw new Error(`${path}: a second contract for ${contract.module}`);
      // order and specificity serve the cascade check, not a reader (spec, get_component).
      const cells = contract.cells.map(
        ({ order: _order, specificity: _specificity, ...cell }) => cell,
      );
      styles[contract.module] = { file: path, cells };
    }
  }
  return styles;
}

// ---- tokens -----------------------------------------------------------------------------------

/**
 * Print every token of one namespace to its final CSS value: a whole-token alias is followed to the
 * token that holds a literal, and a reference inside a composite (a shadow's colour) is printed as
 * the value it resolves to. The serializers are the ones tokens.css is printed with.
 */
function printerFor(ns) {
  const memo = new Map();
  const print = (key) => {
    if (memo.has(key)) return memo.get(key);
    const token = ns.get(key);
    const alias = typeof token.value === 'string' && REFERENCE.exec(token.value);
    let out;
    if (alias) out = print(alias[1]);
    else {
      const type = typeOf(key, ns);
      if (!type || !(type in serialize)) throw new Error(`${key}: cannot print $type ${type}`);
      try {
        out = serialize[type](token.value);
      } catch (reason) {
        throw new Error(`${key}: ${reason}`);
      }
    }
    memo.set(key, out);
    return out;
  };
  const serialize = cssSerializers((value) => print(REFERENCE.exec(value)[1]));
  return print;
}

/** The token a whole-value alias chain ends at, or null when the token is not an alias. */
function finalTarget(ns, key) {
  let current = key;
  let m;
  while ((m = typeof ns.get(current).value === 'string' && REFERENCE.exec(ns.get(current).value)))
    current = m[1];
  return current === key ? null : current;
}

/** A token's own `$description`, read from its source file; group descriptions are not its own. */
function ownDescription(trees, token) {
  let node = trees.get(token.source);
  for (const segment of token.path) node = node?.[segment];
  return typeof node?.$description === 'string' ? node.$description : null;
}

function bundleTokens() {
  let resolved;
  try {
    resolved = resolveTokens(abs(RESOLVER));
  } catch (error) {
    if (error instanceof TokenBuildError) throw new Error(`tokens: ${error.problems.join('; ')}`);
    throw error;
  }
  const sourcePath = (label) => `${TOKENS_DIR}/${label}`;
  const trees = new Map();
  const treeOf = (label) => {
    if (!trees.has(label)) trees.set(label, JSON.parse(readText(sourcePath(label))));
    return trees.get(label);
  };

  const themeBlocks = resolved.blocks.filter((b) => b.modifier === 'theme');
  const otherModifiers = resolved.blocks.filter((b) => b.modifier !== 'theme');
  if (otherModifiers.length)
    throw new Error(`tokens: modifier ${otherModifiers[0].modifier} is not served by this bundle`);
  const namespaces = new Map(resolved.namespaces.map((n) => [n.label, n.tokens]));
  const anyNs = resolved.namespaces[0].tokens;
  const printers = new Map(resolved.namespaces.map((n) => [n.label, printerFor(n.tokens)]));
  const anyPrint = printers.get(resolved.namespaces[0].label);

  const order = [];
  const list = [];

  // The sets, in the order the resolver names their sources; each source's tokens in code-point
  // order, as the resolver flattens them.
  for (const token of resolved.base.values()) {
    const key = token.path.join('.');
    // Typography roles (ADR 0021) are left out for now, by the owner's decision of 2026-12-22: a
    // role prints as four custom properties, and search_tokens serves one value and one `use` per
    // token. Serving them is its own change to this script and to src/data/tokens.ts.
    if (typeOf(key, anyNs) === 'typography') continue;
    treeOf(token.source);
    if (!order.includes(sourcePath(token.source))) order.push(sourcePath(token.source));
    const target = finalTarget(anyNs, key);
    const sources = [sourcePath(token.source)];
    if (target) sources.push(sourcePath(anyNs.get(target).source));
    list.push({
      path: key,
      category: token.path[0],
      tier: token.path[0] === 'color' ? 'primitive' : null,
      type: typeOf(key, anyNs),
      value: anyPrint(key),
      description: ownDescription(trees, token),
      source: [...new Set(sources)],
    });
  }

  // The theme modifier: one entry per path, with the alias and the value under each context.
  const defaultBlock = themeBlocks.find((b) => b.isDefault) ?? themeBlocks[0];
  if (defaultBlock) {
    for (const block of themeBlocks) {
      for (const token of block.tokens.values()) {
        treeOf(token.source);
        if (!order.includes(sourcePath(token.source))) order.push(sourcePath(token.source));
      }
    }
    for (const [key, token] of defaultBlock.tokens) {
      const themes = {};
      const sources = [];
      let description = null;
      for (const block of themeBlocks) {
        const label = `${block.modifier}/${block.context}`;
        const ns = namespaces.get(label);
        const own = block.tokens.get(key);
        const target = finalTarget(ns, key);
        themes[block.context] = { aliasOf: target, value: printers.get(label)(key) };
        sources.push(sourcePath(own.source));
        if (target) sources.push(sourcePath(ns.get(target).source));
        description ??= ownDescription(trees, own);
      }
      list.push({
        path: key,
        category: token.path[0],
        tier: token.path[0] === 'color' ? 'semantic' : null,
        type: typeOf(key, namespaces.get(`${defaultBlock.modifier}/${defaultBlock.context}`)),
        themes,
        description,
        source: [...new Set(sources)],
      });
    }
  }

  return {
    resolver: RESOLVER,
    files: order,
    themes: themeBlocks.map((b) => b.context),
    defaultTheme: defaultBlock?.context ?? null,
    list,
  };
}

// ---- figma ------------------------------------------------------------------------------------

function bundleFigma() {
  const manifest = readJson('.figma/manifest.json');
  const components = readJson('.figma/maps/components.json');
  const tokens = readJson('.figma/maps/tokens.json');
  const fileOf = (sourceKey) => {
    const s = manifest.sources?.[sourceKey];
    return s ? { source: sourceKey, key: s.key, name: s.name, url: s.url } : null;
  };

  const comps = {};
  for (const name of sortedKeys(components.components)) {
    const c = components.components[name];
    comps[name] = {
      codePath: c.codePath ?? null,
      file: fileOf(c.source ?? components.source),
      componentSetId: c.componentSetId ?? null,
      componentId: c.componentId ?? null,
      assetType: c.assetType ?? null,
      variantCount: c.variantCount ?? null,
      axes: c.axes ?? null,
      dependsOn: c.dependsOn ?? [],
      note: c.note ?? null,
    };
  }

  // Token path -> the Figma variable that carries it, keyed `<collection>/<variable name>`. A
  // variable with `code: null` is drift and carries no token, so it is not listed.
  const variables = {};
  for (const id of sortedKeys(tokens.variables)) {
    const code = tokens.variables[id].code;
    if (typeof code === 'string' && !(code in variables)) variables[code] = id;
  }

  return {
    manifest: '.figma/manifest.json',
    components: comps,
    variables: Object.fromEntries(sortedKeys(variables).map((k) => [k, variables[k]])),
  };
}

// ---- guidelines -------------------------------------------------------------------------------

function bundleGuidelines() {
  const records = [];
  for (const r of readDesignRecords()) {
    const file = `docs/design/${r.file}`;
    records.push({
      id: `design/${r.file.replace(/\.md$/, '')}`,
      kind: 'design',
      file,
      title: r.title,
      status: r.status,
      owns: r.owns,
      markdown: readText(file),
    });
  }
  for (const r of readAdrRecords()) {
    const file = `docs/ADR/${r.file}`;
    records.push({
      id: `adr/${r.num}`,
      kind: 'adr',
      file,
      title: r.title,
      status: r.status,
      owns: null,
      markdown: readText(file),
    });
  }
  return records;
}

// ---- run --------------------------------------------------------------------------------------

async function render() {
  const bundle = {
    _doc: 'GENERATED by `pnpm mcp-data` from the artifacts the repo already checks (ADR 0018). Do not edit; `pnpm mcp-data:check` fails when it drifts.',
    _schema: SCHEMA_VERSION,
    config: bundleConfig(),
    catalogue: bundleCatalogue(),
    styles: bundleStyles(),
    tokens: bundleTokens(),
    figma: bundleFigma(),
    guidelines: bundleGuidelines(),
  };
  const options = (await prettier.resolveConfig(OUT_FILE)) ?? {};
  return prettier.format(JSON.stringify(bundle), { ...options, filepath: OUT_FILE });
}

/** Name the top-level keys that differ, so a failure says which artifact moved. */
function describeDrift(current, expected) {
  let a;
  try {
    a = JSON.parse(current);
  } catch {
    return [`${rel(OUT_FILE)}: is not valid JSON`];
  }
  const b = JSON.parse(expected);
  const keys = [...new Set([...Object.keys(a), ...Object.keys(b)])].sort(byCodePoint);
  const lines = keys
    .filter((k) => JSON.stringify(a[k]) !== JSON.stringify(b[k]))
    .map((k) => `${k}: differs from its source artifacts`);
  return lines.length ? lines : [`${rel(OUT_FILE)}: differs in formatting only`];
}

let expected;
try {
  expected = await render();
} catch (error) {
  console.error(`mcp-data failed — ${error.message}`);
  process.exit(1);
}
const size = `${(Buffer.byteLength(expected) / 1024).toFixed(0)} KB`;

if (check) {
  if (!existsSync(OUT_FILE)) {
    console.error(`mcp-data:check failed — ${rel(OUT_FILE)} is missing. Run \`pnpm mcp-data\`.`);
    process.exit(1);
  }
  const current = readFileSync(OUT_FILE, 'utf8').replace(/\r\n/g, '\n');
  if (current !== expected) {
    console.error('mcp-data:check failed — the MCP data bundle does not match its sources.\n');
    for (const line of describeDrift(current, expected)) console.error(`  ${line}`);
    console.error('\nRun `pnpm mcp-data` and commit the result.');
    process.exit(1);
  }
  console.log(`mcp-data:check OK — ${rel(OUT_FILE)} (${size}) matches its sources.`);
} else {
  const current = existsSync(OUT_FILE)
    ? readFileSync(OUT_FILE, 'utf8').replace(/\r\n/g, '\n')
    : null;
  if (current === expected) console.log(`mcp-data — already current (${size}).`);
  else {
    mkdirSync(dirname(OUT_FILE), { recursive: true });
    writeFileSync(OUT_FILE, expected);
    console.log(`mcp-data — wrote ${rel(OUT_FILE)} (${size}).`);
  }
}
