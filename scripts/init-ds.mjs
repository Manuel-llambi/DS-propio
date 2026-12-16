#!/usr/bin/env node
/**
 * `pnpm init-ds <name> [--dry]` — brand this template once.
 *
 * Renames, in one pass:
 *   @ds/…          -> @<name>/…        package scope
 *   --ds-…         -> --<name>-…       CSS custom properties
 *   data-ds-…      -> data-<name>-…    component anatomy attributes
 *   ds_tokens, …   -> <name>_tokens, … the Dart packages (ds_tokens, ds_ui) and every snake-case
 *                                      Dart name and file name that carries the brand (ds_button)
 *   DsColors, …    -> <Name>Colors, …  the Dart class prefix, in .dart and .md files only
 *   ds.config.json                     the identity itself
 *
 * WHY A CODEMOD RATHER THAN FIND-AND-REPLACE
 * The three prefixes above are the same decision expressed in three syntaxes, and they must move
 * together. Renaming the scope but not the token prefix leaves a repo that builds, tests green,
 * and is wrong — the CSS variables no longer match the package that documents them, and nothing
 * anywhere reports it. That is exactly the class of breach this repo gates elsewhere; here it is
 * cheaper to make the operation atomic than to check it afterwards.
 *
 * Run it ONCE, before writing any components. It is not a migration tool.
 */

import { readFileSync, writeFileSync, readdirSync, renameSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, resolve, join, relative, basename } from 'node:path';

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');

const SKIP_DIRS = new Set([
  'node_modules',
  '.git',
  'dist',
  'build',
  '.vite',
  '.turbo',
  'storybook-static',
  'coverage',
  '.dart_tool',
]);

/**
 * Two files must not be rewritten:
 *   init-ds.mjs   — it contains the rename rules themselves, and rewriting them mid-run would
 *                   both corrupt the tool and make the operation non-repeatable.
 *   pnpm-lock.yaml— a lockfile is generated, and regexing it risks a subtly invalid graph.
 *                   `pnpm install` regenerates it correctly from the renamed manifests.
 */
const SKIP_FILES = new Set(['scripts/init-ds.mjs', 'pnpm-lock.yaml']);
//
// A FILE TYPE MISSING FROM THIS LIST IS THE HALF-RENAME THIS TOOL EXISTS TO PREVENT. Adding a new
// kind of source file to the repo means checking this list.
const EXTENSIONS = new Set([
  '.ts',
  '.tsx',
  '.js',
  '.jsx',
  '.mjs',
  '.cjs',
  '.json',
  '.css',
  '.md',
  '.html',
  '.yaml',
  '.yml',
  '.dart',
]);

const args = process.argv.slice(2);
const check = args.includes('--check');
const dry = args.includes('--dry') || check;
const current = JSON.parse(readFileSync(join(REPO_ROOT, 'ds.config.json'), 'utf8'));
const name = args.find((a) => !a.startsWith('-')) ?? (check ? current.name : undefined);

function fatal(msg) {
  console.error(msg);
  process.exit(1);
}

if (!name) {
  fatal(
    'Usage: pnpm init-ds <name> [--dry]\n\n  <name>  lowercase letters and digits, e.g. `acme`',
  );
}
if (!/^[a-z][a-z0-9]*$/.test(name)) {
  fatal(
    `"${name}" is not usable as a prefix.\n\n` +
      'It becomes an npm scope, a CSS custom-property namespace, a data-attribute prefix and a Dart\n' +
      'package name (<name>_tokens, <name>_ui) and class prefix, so it\n' +
      'must be lowercase letters and digits, starting with a letter. No dashes: a dash would make\n' +
      '--<name>-color-fill- ambiguous about where the prefix ends.',
  );
}

const from = check ? 'ds' : current.name;

if (!check && from === name) {
  fatal(`This repo is already branded "${name}". init-ds runs once; it is not a migration tool.`);
}
if (!check && from !== 'ds') {
  fatal(
    `This repo has already been branded "${from}". init-ds runs once, before any components exist.\n` +
      'Re-branding an established system is a different and much larger operation — every published\n' +
      'package name and every consumer stylesheet reference would move with it.',
  );
}

// Order matters: `data-ds-` must be rewritten before the bare `--ds-`/`@ds/` rules, or a partial
// match leaves a half-renamed attribute.
//
// There is deliberately NO blanket `ds-` rule: `.claude/skills/` holds `ds-decide`, which is agent
// tooling rather than the brand, and renaming it would break the name it is invoked by.
//
// The Dart packages carry the brand twice. In snake case: the package names, `<name>_tokens`
// (ADR 0013, rule 9) and `<name>_ui` (ADR 0015, rule 8), and the files named after the brand, such as
// each package's entry file and `<name>_button.dart`; a file whose name carries it is moved too. In
// PascalCase: the class prefix, `<Name>Colors`, `_<Name>Primitives`, `<Name>Button`.
// The class-prefix rule is limited to .dart and .md, because a capitalised two-letter prefix also
// occurs by chance inside hashes and words in other files.
const pascal = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const DART_PACKAGE = new RegExp(`(?<![A-Za-z0-9_])${from}_(?=[a-z])`, 'g');
const RULES = [
  [new RegExp(`data-${from}-`, 'g'), `data-${name}-`],
  [new RegExp(`@${from}/`, 'g'), `@${name}/`],
  [new RegExp(`--${from}-`, 'g'), `--${name}-`],
  [DART_PACKAGE, `${name}_`],
  [new RegExp(`(?<![A-Za-z0-9])${pascal(from)}(?=[A-Z])`, 'g'), pascal(name), ['.dart', '.md']],
];
const appliesTo = (file, only) => !only || only.includes(file.slice(file.lastIndexOf('.')));

function* walk(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true }).sort((a, b) =>
    a.name < b.name ? -1 : 1,
  )) {
    // Skip by DENYLIST, never by an allowlist of dot-directories.
    //
    // This was an allowlist once (.figma, .ai, .claude, .github) and it silently missed
    // apps/storybook/.storybook — so a renamed repo shipped Storybook config importing a package
    // scope that no longer existed, and nothing failed until someone switched Storybook on weeks
    // later. A denylist fails the safe way: a new dot-directory gets renamed by default rather
    // than skipped by default.
    if (SKIP_DIRS.has(entry.name)) continue;

    const full = join(dir, entry.name);
    if (entry.isDirectory()) yield* walk(full);
    else if (EXTENSIONS.has(entry.name.slice(entry.name.lastIndexOf('.')))) yield full;
  }
}

const changed = [];

for (const file of walk(REPO_ROOT)) {
  const rel = relative(REPO_ROOT, file).split('\\').join('/');
  if (SKIP_FILES.has(rel)) continue;

  const rules = RULES.filter(([, , only]) => appliesTo(rel, only));
  const before = readFileSync(file, 'utf8');
  let after = before;
  for (const [re, to] of rules) after = after.replace(re, to);
  // A file named after the brand in snake case (a package's entry file, a widget) moves with it.
  const renamedTo = basename(rel).replace(DART_PACKAGE, `${name}_`);
  const target = renamedTo === basename(rel) ? rel : `${dirname(rel)}/${renamedTo}`;
  if (after !== before || target !== rel) {
    const hits =
      rules.reduce((n, [re]) => n + (before.match(re)?.length ?? 0), 0) + (target !== rel ? 1 : 0);
    changed.push({ file: target === rel ? rel : `${rel} -> ${target}`, path: target, hits });
    if (!dry) {
      writeFileSync(file, after);
      if (target !== rel) renameSync(file, join(REPO_ROOT, target));
    }
  }
}

// Check with exactly the rename patterns and traversal rules. Never maintain a second grep list.
if (check) {
  if (current.name === from)
    fatal('Brand the repository before checking for old-prefix stragglers.');
  if (changed.length)
    fatal(changed.map((c) => `${c.file}: ${c.hits} old-prefix occurrence(s)`).join('\n'));
  console.log('No old-prefix stragglers across all rename rules.');
  process.exit(0);
}

// ds.config.json is rewritten from the parsed object rather than by regex, so the identity fields
// move even though they hold bare `ds` with none of the three syntaxes around it.
const cfgPath = join(REPO_ROOT, 'ds.config.json');
const cfg = JSON.parse(readFileSync(cfgPath, 'utf8'));
cfg.name = name;
cfg.scope = `@${name}`;
cfg.tokenPrefix = name;
cfg.dataPrefix = name;
if (!dry) writeFileSync(cfgPath, JSON.stringify(cfg, null, 2) + '\n');

// ---------------------------------------------------------------------------------------

// A longer or shorter name changes string widths inside markdown tables, so Prettier's column
// alignment goes stale and `pnpm verify` fails on format:check. Reformatting here is not a
// nicety: the first command a new user runs must leave the repo green, or the first thing they
// see is a red gate they did not cause.
if (!dry && changed.length) {
  try {
    execFileSync(
      'npx',
      // --ignore-unknown: .dart files are renamed too, and Prettier has no parser for them.
      [
        'prettier',
        '--write',
        '--ignore-unknown',
        '--log-level',
        'warn',
        ...changed.map((c) => c.path),
      ],
      {
        cwd: REPO_ROOT,
        stdio: 'pipe',
        shell: process.platform === 'win32',
      },
    );
  } catch {
    console.warn(
      '\nNote: could not run Prettier automatically. Run `pnpm format` before `pnpm verify`.',
    );
  }
}

const total = changed.reduce((n, c) => n + c.hits, 0);
console.log(
  `${dry ? '[dry run] would rename' : 'renamed'} "${from}" -> "${name}" — ` +
    `${total} occurrence(s) across ${changed.length} file(s), plus ds.config.json.\n`,
);
for (const c of changed) console.log(`  ${String(c.hits).padStart(4)}  ${c.file}`);

if (dry) {
  console.log('\nNothing was written. Re-run without --dry to apply.');
} else {
  console.log('\nDone. Next:');
  console.log('  pnpm install        # the workspace links move with the scope');
  console.log(
    '  pnpm mcp-data       # the MCP data bundle is regenerated from the renamed sources',
  );
  console.log('  pnpm verify         # should be green on an empty repo');
}
