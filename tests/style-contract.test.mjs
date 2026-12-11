import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import Ajv from 'ajv';
import { extractCells, renderAll, StyleContractError } from '../scripts/style-contract.mjs';

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SRC_DIR = join(REPO_ROOT, 'packages/react/src');

// Prefixes other than the repo's own, so a hard-coded prefix in the extractor cannot pass.
const T = 'acme';
const D = 'acmex';

const token = (path, type) => [`--${T}-${path.split('.').join('-')}`, { path, type }];
const TOKENS = new Map([
  token('color.brand.default', 'color'),
  token('color.brand.subtle', 'color'),
  token('color.border.focus', 'color'),
  token('color.border.default', 'color'),
  token('border-width.1', 'dimension'),
  token('border-width.2', 'dimension'),
  token('spacing.4', 'dimension'),
  token('spacing.8', 'dimension'),
  token('size.16', 'dimension'),
  token('radius.8', 'dimension'),
  token('duration.500', 'duration'),
]);

const ctx = () => ({ tokens: TOKENS, tokenPrefix: T, dataPrefix: D, file: 'fixture.module.css' });
const extract = (css) => extractCells(css, ctx());
const only = (css) => {
  const cells = extract(css);
  expect(cells).toHaveLength(1);
  return cells[0];
};
const fails = (css, pattern) => {
  expect(() => extract(css)).toThrow(StyleContractError);
  expect(() => extract(css)).toThrow(pattern);
};

const BG = `background-color: var(--${T}-color-brand-default);`;
const BRAND = { backgroundColor: { token: 'color.brand.default' } };

describe('vocabulary forms', () => {
  it('reads a part, a variant and states, sorted', () => {
    expect(
      only(`.root[data-${D}-size='lg']:hover[data-popup-open]:not([data-disabled]) { ${BG} }`),
    ).toEqual({
      part: 'root',
      when: { size: 'lg', state: ['hover', 'popup-open'], exceptState: ['disabled'] },
      order: 0,
      specificity: [0, 5, 0],
      props: BRAND,
    });
  });

  it('reads a valued Base UI attribute as name=value', () => {
    expect(only(`.root[data-orientation='vertical'] { ${BG} }`).when).toEqual({
      state: ['orientation=vertical'],
    });
  });

  it('reads > svg as the icon slot and > button as the trigger slot, with their own states', () => {
    expect(only(`.root > svg { ${BG} }`)).toMatchObject({ part: 'root', slot: 'icon', when: {} });
    expect(only(`.root > button[data-popup-open] { ${BG} }`)).toMatchObject({
      slot: 'trigger',
      when: { slotState: ['popup-open'] },
    });
    expect(only(`.item > svg:last-child { ${BG} }`).when).toEqual({ slotState: ['last-child'] });
  });

  it('reads ::placeholder and ::after as slots', () => {
    expect(only(`.input::placeholder { color: var(--${T}-color-brand-default); }`)).toMatchObject({
      part: 'input',
      slot: 'placeholder',
    });
    expect(only(`.arrow::after { ${BG} }`).slot).toBe('after');
  });

  it('reads > :not(svg, .part) as the remaining children', () => {
    expect(only(`.root[data-${D}-look='card'] > :not(svg, .content) { min-width: 0; }`)).toEqual({
      part: 'root',
      slot: 'children',
      except: [{ slot: 'icon' }, { part: 'content' }],
      when: { look: 'card' },
      order: 0,
      specificity: [0, 3, 0],
      props: { minWidth: { keyword: '0' } },
    });
  });

  it('reads :has(> .child:state) and :has(.child[state]) as childState', () => {
    expect(only(`.root:has(> .input:focus-visible) { ${BG} }`).when).toEqual({
      childState: { part: 'input', state: ['focus-visible'] },
    });
    expect(only(`.root:has(.input[data-invalid]) { ${BG} }`).when).toEqual({
      childState: { part: 'input', state: ['invalid'] },
    });
    expect(only(`.thumb:has(:focus-visible) { ${BG} }`).when).toEqual({
      childState: { state: ['focus-visible'] },
    });
  });

  it('reads :not(:has(> .child[state])) as exceptChildState', () => {
    const cell = only(`.root:hover:not(:has(> .input[data-disabled])) { ${BG} }`);
    expect(cell.when).toEqual({
      state: ['hover'],
      exceptChildState: { part: 'input', state: ['disabled'] },
    });
    expect(cell.specificity).toEqual([0, 4, 0]);
  });

  it('reads :has(.part) with no state as contains', () => {
    expect(only(`.inputGroup:has(.chip) { padding-left: var(--${T}-spacing-4); }`).when).toEqual({
      contains: { part: 'chip' },
    });
    expect(only(`.root:has(> .fallback > svg) { ${BG} }`).when).toEqual({
      contains: { part: 'fallback', slot: 'icon' },
    });
  });

  it('applies a root ancestor variant to the descendant part, without within', () => {
    const cell = only(`.root[data-${D}-level='low'] .indicator { ${BG} }`);
    expect(cell).toMatchObject({ part: 'indicator', when: { level: 'low' } });
    expect(cell).not.toHaveProperty('within');
    expect(only(`.root[data-${D}-size='sm'] .fallback > svg { ${BG} }`)).toMatchObject({
      part: 'fallback',
      slot: 'icon',
      when: { size: 'sm' },
    });
  });

  it('records any other ancestor as within, with its states', () => {
    expect(only(`.content .link { ${BG} }`)).toMatchObject({ part: 'link', within: 'content' });
    expect(only(`.scrollbar:hover .thumb { ${BG} }`)).toMatchObject({
      part: 'thumb',
      within: 'scrollbar',
      when: { withinState: ['hover'] },
    });
  });

  it('reads the media conditions and skips @keyframes', () => {
    expect(only(`@media (hover: hover) { .root:hover { ${BG} } }`).when).toEqual({
      state: ['hover'],
      pointerOnly: true,
    });
    expect(
      only(`@media (prefers-reduced-motion: reduce) { .bar { animation: none; } }`),
    ).toMatchObject({
      when: { reducedMotion: true },
      props: { animationDuration: { keyword: 'none' } },
    });
    expect(extract(`@keyframes spin { from { width: 0; } to { width: 10px; } }`)).toEqual([]);
  });

  it('gives each selector of a list its own cell, with the rule order shared', () => {
    const cells = extract(`.a { ${BG} } .b, .c:hover { ${BG} }`);
    expect(cells.map((c) => [c.part, c.order])).toEqual([
      ['a', 0],
      ['b', 1],
      ['c', 1],
    ]);
  });
});

describe('values', () => {
  it('tags tokens, keywords, runtime variables and literals', () => {
    expect(
      only(
        `.r { color: var(--${T}-color-brand-default); opacity: 0; width: var(--anchor-width); max-width: 100vw; }`,
      ).props,
    ).toEqual({
      color: { token: 'color.brand.default' },
      opacity: { keyword: '0' },
      width: { runtime: '--anchor-width' },
      maxWidth: { literal: '100vw' },
    });
  });

  it('reads the focus ring and calc(var * n) as named shapes', () => {
    expect(
      only(
        `.r { box-shadow: inset 0 0 0 var(--${T}-border-width-1) var(--${T}-color-border-focus); outline-offset: calc(-1 * var(--${T}-border-width-2)); }`,
      ).props,
    ).toEqual({
      boxShadow: {
        shape: 'inset-ring',
        width: { token: 'border-width.1' },
        color: { token: 'color.border.focus' },
      },
      outlineOffset: { shape: 'multiply', value: { token: 'border-width.2' }, factor: -1 },
    });
  });

  it('keeps only the duration of an animation', () => {
    expect(
      only(`.r { animation: spin calc(var(--${T}-duration-500) * 2) linear infinite; }`).props,
    ).toEqual({
      animationDuration: { shape: 'multiply', value: { token: 'duration.500' }, factor: 2 },
    });
  });
});

describe('shorthands', () => {
  it('keeps a one-value shorthand and expands a multi-value one to longhands', () => {
    expect(
      only(
        `.r { padding: var(--${T}-spacing-4); margin: 0 var(--${T}-spacing-8); gap: var(--${T}-spacing-8) var(--${T}-spacing-4); border-radius: var(--${T}-radius-8) 0 0 var(--${T}-radius-8); }`,
      ).props,
    ).toEqual({
      padding: { token: 'spacing.4' },
      marginTop: { keyword: '0' },
      marginRight: { token: 'spacing.8' },
      marginBottom: { keyword: '0' },
      marginLeft: { token: 'spacing.8' },
      rowGap: { token: 'spacing.8' },
      columnGap: { token: 'spacing.4' },
      borderTopLeftRadius: { token: 'radius.8' },
      borderTopRightRadius: { keyword: '0' },
      borderBottomRightRadius: { keyword: '0' },
      borderBottomLeftRadius: { token: 'radius.8' },
    });
  });

  it('splits border, border-<side> and outline by what each value is', () => {
    expect(
      only(
        `.r { border: var(--${T}-border-width-1) solid var(--${T}-color-border-default); outline: none; background: transparent; }`,
      ).props,
    ).toEqual({
      borderWidth: { token: 'border-width.1' },
      borderStyle: { keyword: 'solid' },
      borderColor: { token: 'color.border.default' },
      outlineStyle: { keyword: 'none' },
      backgroundColor: { keyword: 'transparent' },
    });
    expect(only(`.r { border-bottom: 0; }`).props).toEqual({ borderBottomWidth: { keyword: '0' } });
  });

  it('fails on a rule that sets a shorthand and one of its longhands', () => {
    fails(`.r { border: 0; border-bottom: 0; }`, /sets borderWidth and its longhand/);
  });

  it('drops non-visual declarations and skips an all-layout rule before reading its selector', () => {
    expect(only(`.r { display: flex; inset: 0; ${BG} }`).props).toEqual(BRAND);
    // `:empty` and `p > span` are not in the vocabulary, but these rules carry nothing visual.
    expect(extract(`.empty:empty { display: none; } .r > span { align-self: stretch; }`)).toEqual(
      [],
    );
  });
});

describe('failures name the file, the line and the selector', () => {
  it('fails on an unknown pseudo-class', () => {
    fails(`.r:focus { ${BG} }`, /fixture\.module\.css:1 `\.r:focus`.*not in the vocabulary/);
  });

  it('fails on an element child that is not a slot', () => {
    fails(`.r > span { ${BG} }`, /not a slot the vocabulary reads/);
  });

  it('fails on an unknown Base UI attribute', () => {
    fails(`.r[data-open] { ${BG} }`, /not a Base UI state/);
  });

  it('fails on a token variable that matches no token path', () => {
    fails(`.r { color: var(--${T}-color-nope); }`, /--acme-color-nope matches no token path/);
  });

  it('fails on a multi-token value that is not a named shape', () => {
    fails(
      `.r { box-shadow: 0 1px 2px var(--${T}-color-brand-default); }`,
      /box-shadow.*not a named shape/,
    );
    fails(`.r { width: var(--${T}-size-16) var(--${T}-size-16); }`, /the property takes one/);
  });

  it('fails on an unknown function, @media and shorthand overlap', () => {
    fails(`.r { color: rgb(0 0 0); }`, /function the vocabulary does not read/);
    fails(`@media (min-width: 1px) { .r { ${BG} } }`, /@media .* not a condition/);
    fails(
      `.r { padding: 0; padding-left: var(--${T}-spacing-4); }`,
      /sets padding and its longhand/,
    );
  });
});

describe('the repository', () => {
  it('is deterministic: two runs render byte-identical files', async () => {
    const a = await renderAll();
    const b = await renderAll();
    expect([...a.keys()]).toEqual([...b.keys()]);
    for (const [file, content] of a) expect(b.get(file)).toBe(content);
  });

  it('every committed contract validates against the schema', () => {
    const schema = JSON.parse(readFileSync(join(REPO_ROOT, 'scripts/style-contract.schema.json')));
    const validate = new Ajv({ allErrors: true, strict: false }).compile(schema);
    const files = readdirSync(SRC_DIR)
      .filter((d) => statSync(join(SRC_DIR, d)).isDirectory())
      .flatMap((d) =>
        readdirSync(join(SRC_DIR, d))
          .filter((f) => f.endsWith('.style.json'))
          .map((f) => join(SRC_DIR, d, f)),
      );
    expect(files.length).toBeGreaterThan(0);
    for (const file of files) {
      const ok = validate(JSON.parse(readFileSync(file, 'utf8')));
      expect(
        ok ? [] : validate.errors.map((e) => `${file} ${e.instancePath} ${e.message}`),
      ).toEqual([]);
    }
  });
});
