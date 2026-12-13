#!/usr/bin/env node
/**
 * `pnpm dev:tokens` — rebuild the tokens whenever a source changes.
 *
 * Watches `packages/tokens/tokens/` and `ds.config.json`, and runs the same build as
 * `pnpm --filter @ds/tokens build`: `build/tokens.css` and the Dart package in
 * `packages/tokens_dart/`. Builds once at start, then once per burst of changes. A failed build
 * is reported and the watch keeps running. Ctrl+C stops it.
 *
 * A convenience, not a gate: the pre-commit hook (ADR 0017) and `pnpm tokens-dart:check` in CI
 * are what catch a stale Dart package.
 */

import { spawnSync } from 'node:child_process';
import { watch } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const TOKENS_PACKAGE = resolve(REPO_ROOT, 'packages', 'tokens');
const BUILD_SCRIPT = resolve(TOKENS_PACKAGE, 'scripts', 'build.mjs');
const DEBOUNCE_MS = 200;

const time = () => new Date().toTimeString().slice(0, 8);

function build() {
  const result = spawnSync(process.execPath, [BUILD_SCRIPT], {
    cwd: TOKENS_PACKAGE,
    encoding: 'utf8',
  });
  if (result.status === 0) {
    console.log(`[${time()}] tokens built: tokens.css and the Dart package are up to date.`);
  } else {
    console.error(`[${time()}] token build failed:`);
    process.stderr.write(result.stdout + result.stderr);
  }
}

let timer;
const schedule = () => {
  clearTimeout(timer);
  timer = setTimeout(build, DEBOUNCE_MS);
};

build();
watch(resolve(TOKENS_PACKAGE, 'tokens'), schedule);
watch(resolve(REPO_ROOT, 'ds.config.json'), schedule);
console.log(`[${time()}] watching packages/tokens/tokens/ and ds.config.json — Ctrl+C to stop.`);
