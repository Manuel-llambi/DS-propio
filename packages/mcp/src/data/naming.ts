/**
 * The two names every answer derives the same way: a token's CSS custom property, from the bundled
 * `tokenPrefix` (ADR 0009), and a Figma node's URL, from the manifest's file URL.
 */
import { bundle } from './bundle.js';

/** `color.brand.default` -> `--ds-color-brand-default`, as packages/tokens/build/tokens.css names it. */
export function cssVar(path: string, prefix = bundle.config.tokenPrefix): string {
  return `--${prefix}-${path.split('.').join('-')}`;
}

/** What to write in a stylesheet for a token: `var(--ds-color-brand-default)`. */
export function cssUse(path: string): string {
  return `var(${cssVar(path)})`;
}

/** `<file url>?node-id=<id with ":" replaced by "-">`. */
export function figmaUrl(fileUrl: string, nodeId: string): string {
  return `${fileUrl}?node-id=${nodeId.split(':').join('-')}`;
}

/** The import line of a module's exports: `import { Button } from '@ds/react';`. */
export function importLine(exports: string[]): string | null {
  if (!exports.length) return null;
  return `import { ${exports.join(', ')} } from '${bundle.config.scope}/react';`;
}
