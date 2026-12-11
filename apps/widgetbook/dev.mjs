#!/usr/bin/env node
/**
 * `pnpm dev:widgetbook` — run the Widgetbook app (ADR 0016) with `flutter run`, in Chrome unless
 * WIDGETBOOK_DEVICE names another Flutter device (`flutter devices` lists them).
 *
 * A launcher rather than an inline `cd apps/widgetbook && flutter run` in package.json, for the same
 * reason as apps/storybook/dev.mjs: pnpm runs scripts through cmd.exe on Windows, where POSIX
 * variable expansion is not available. Flutter itself is not installed by pnpm; it must be on PATH.
 */
import { spawn } from 'node:child_process';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const device = process.env.WIDGETBOOK_DEVICE || 'chrome';
if (!/^[A-Za-z0-9_.-]+$/.test(device)) {
  console.error(`WIDGETBOOK_DEVICE must be a Flutter device id, got "${device}".`);
  process.exit(1);
}

const child = spawn('flutter', ['run', '-d', device, ...process.argv.slice(2)], {
  cwd: dirname(fileURLToPath(import.meta.url)),
  stdio: 'inherit',
  shell: process.platform === 'win32',
});
child.on('error', (error) => {
  console.error(`Could not start flutter (${error.message}). Is the Flutter SDK on PATH?`);
  process.exit(1);
});
child.on('exit', (code) => process.exit(code ?? 1));
