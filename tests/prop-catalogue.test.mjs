import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

// The generator runs on import, so this reads what it committed. `pnpm prop-catalogue:check`
// proves the committed files are what the generator writes; this proves what they say.
const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const read = (path) => JSON.parse(readFileSync(join(REPO_ROOT, path), 'utf8'));
const index = read('packages/react/prop-catalogue.json');

describe('prop catalogue — origin (ADR 0006, rule 6)', () => {
  it('is schema 1.1, in the index and in every module file', () => {
    expect(index._schema).toBe('1.1');
    for (const { file } of Object.values(index.modules)) expect(read(file)._schema).toBe('1.1');
  });

  it('gives every prop an origin of "ds" or "base-ui"', () => {
    for (const { file } of Object.values(index.modules))
      for (const [name, { props }] of Object.entries(read(file).components))
        for (const [prop, { origin }] of Object.entries(props))
          expect(['ds', 'base-ui'], `${name}.${prop}`).toContain(origin);
  });

  it("marks Button's own props as ds and the ones Base UI declares as base-ui", () => {
    const { props } = read('packages/react/src/button/Button.props.json').components.Button;
    expect(props.variant.origin).toBe('ds');
    expect(props.size.origin).toBe('ds');
    for (const prop of ['nativeButton', 'render', 'focusableWhenDisabled', 'className', 'style'])
      expect(props[prop].origin, prop).toBe('base-ui');
  });
});
