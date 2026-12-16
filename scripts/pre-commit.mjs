#!/usr/bin/env node
/**
 * The pre-commit hook, run by `.githooks/pre-commit` (ADR 0017,
 * docs/ADR/0017-a-pre-commit-hook-stops-a-commit-whose-generated-token-package-is-stale.md).
 *
 * What it catches that nothing else would before the push: a commit that changes the token
 * sources, their build or the generated Dart package, while the committed Dart package no longer
 * matches what the build would generate. CI's `pnpm tokens-dart:check` stays the final barrier;
 * this only moves the finding to the machine that made the change.
 *
 * When the package is stale it regenerates it, stops the commit and lists what changed. It never
 * stages anything: the person reviews the regenerated files, adds them and commits again.
 */

import { spawnSync } from 'node:child_process';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const TOKENS_PACKAGE = resolve(REPO_ROOT, 'packages', 'tokens');
const BUILD_SCRIPT = resolve(TOKENS_PACKAGE, 'scripts', 'build.mjs');

/** A staged path that can change what the build generates, or what is committed from it. */
const isTokenPath = (path) =>
  path.startsWith('packages/tokens/tokens/') ||
  // The build and the resolver it imports (scripts/resolve.mjs): both shape the generated output.
  path.startsWith('packages/tokens/scripts/') ||
  path === 'ds.config.json' ||
  path.startsWith('packages/tokens_dart/');

const git = (...args) => spawnSync('git', args, { cwd: REPO_ROOT, encoding: 'utf8' });

/** The token build, run as `pnpm --filter @ds/tokens build` runs it: from the package directory. */
const runBuild = (...args) =>
  spawnSync(process.execPath, [BUILD_SCRIPT, ...args], { cwd: TOKENS_PACKAGE, encoding: 'utf8' });

const staged = git('diff', '--cached', '--name-only', '--diff-filter=ACMRD', '-z');
if (staged.status !== 0) {
  process.stderr.write(staged.stderr);
  process.exit(1);
}
if (!staged.stdout.split('\0').some(isTokenPath)) process.exit(0);

if (runBuild('--check').status === 0) process.exit(0);

const build = runBuild();
if (build.status !== 0) {
  console.error('pre-commit: the token build failed, so the commit was stopped.\n');
  process.stderr.write(build.stdout + build.stderr);
  process.exit(1);
}

const changed = git('status', '--porcelain', '--untracked-files=all', '--', 'packages/tokens_dart')
  .stdout.split('\n')
  .filter(Boolean)
  .map((line) => `  ${line}`);

console.error(
  [
    'pre-commit: commit stopped.',
    '',
    'The generated Dart token package (packages/tokens_dart) was out of date with the token',
    'sources, and has been regenerated. Changed files:',
    '',
    ...(changed.length ? changed : ['  (none against HEAD: the stale copy is the one staged)']),
    '',
    'Review them, `git add` them, and commit again.',
  ].join('\n'),
);
process.exit(1);
