#!/usr/bin/env node
/**
 * `prepare` — point git at the versioned hooks in `.githooks/` (ADR 0017,
 * docs/ADR/0017-a-pre-commit-hook-stops-a-commit-whose-generated-token-package-is-stale.md).
 *
 * Runs on every `pnpm install`, so whoever clones the repo gets the pre-commit hook without a
 * separate step. Outside a git work tree (a tarball, an install with no git on the PATH) it does
 * nothing, and it never fails the install: the hook is a local convenience, CI is the barrier.
 */

import { spawnSync } from 'node:child_process';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const git = (...args) => spawnSync('git', args, { cwd: REPO_ROOT, encoding: 'utf8' });

if (git('rev-parse', '--is-inside-work-tree').status !== 0) process.exit(0);

const set = git('config', 'core.hooksPath', '.githooks');
console.log(
  set.status === 0
    ? 'git hooks: core.hooksPath set to .githooks (ADR 0017).'
    : 'git hooks: could not set core.hooksPath; the pre-commit hook will not run.',
);
