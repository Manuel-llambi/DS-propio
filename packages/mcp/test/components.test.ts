import { describe, expect, it } from 'vitest';
import { getComponent, listComponents, orderProps } from '../src/data/components.js';
import { cssVar, figmaUrl } from '../src/data/naming.js';

describe('naming', () => {
  it('derives the CSS custom property from tokenPrefix', () => {
    expect(cssVar('color.brand.default')).toBe('--ds-color-brand-default');
    expect(cssVar('border-width.1', 'acme')).toBe('--acme-border-width-1');
  });

  it('builds a Figma URL with the node id dashed', () => {
    expect(figmaUrl('https://www.figma.com/design/K/F', '6:3994')).toBe(
      'https://www.figma.com/design/K/F?node-id=6-3994',
    );
  });
});

describe('list_components', () => {
  it('lists every module of the catalogue, hooks included', () => {
    const all = listComponents(undefined, 100);
    expect(all.total).toBe(46);
    expect(all.count).toBe(46);
  });

  it('matches component names case-insensitively', () => {
    const r = listComponents('ACCORDION.trig', 100) as { modules: { module: string }[] };
    expect(r.modules.map((m) => m.module)).toEqual(['accordion']);
  });

  it('returns count 0 and a hint for no match', () => {
    const r = listComponents('nothing-like-this', 100);
    expect(r.count).toBe(0);
    expect(r.hint).toContain('without query');
  });
});

describe('get_component', () => {
  const button = getComponent({ name: 'Button' }) as any;

  it('lists own props first, then Base UI props, each in code-point order', () => {
    expect(Object.keys(button.components.Button.props)).toEqual([
      'size',
      'variant',
      'className',
      'focusableWhenDisabled',
      'nativeButton',
      'render',
      'style',
    ]);
    expect(button.components.Button.props.variant.origin).toBe('ds');
    expect(
      Object.keys(orderProps({ b: { origin: 'base-ui' }, a: { origin: 'ds' } } as any)),
    ).toEqual(['a', 'b']);
  });

  it('summarizes the tokens per part with their CSS names', () => {
    expect(button.styleSummary.parts.root).toContain('color.brand.default');
    expect(button.styleSummary.parts['root > icon']).toEqual(['size.16', 'size.20']);
    expect(button.styleSummary.cssVars['size.16']).toBe('--ds-size-16');
    expect(button.style).toBeUndefined();
  });

  it('returns the Figma node and its URL', () => {
    expect(button.figma.nodeId).toBe('6:3994');
    expect(button.figma.url).toBe(
      'https://www.figma.com/design/XsHRYuRuzQOj7FaXZ8KbIc/Untitled?node-id=6-3994',
    );
    expect(button.source).toEqual([
      'packages/react/src/button/Button.props.json',
      'packages/react/src/button/Button.style.json',
      '.figma/maps/components.json',
    ]);
  });

  it('filters the full contract by part and state, adding cssVar to every token', () => {
    const r = getComponent({
      name: 'button',
      include: ['style'],
      part: 'root',
      state: 'hover',
    }) as any;
    expect(r.style.cells.length).toBeGreaterThan(0);
    for (const cell of r.style.cells) {
      expect(cell.when.state).toContain('hover');
      expect(cell.order).toBeUndefined();
    }
    const primary = r.style.cells.find((c: any) => c.when.variant === 'primary');
    expect(primary.props.backgroundColor).toEqual({
      token: 'color.brand.hover',
      cssVar: '--ds-color-brand-hover',
    });
  });

  it('selects the cells with no state for state "default"', () => {
    const r = getComponent({ name: 'button', include: ['style'], state: 'default' }) as any;
    expect(r.style.cells.every((c: any) => !c.when.state)).toBe(true);
  });

  it('adds cssVar inside shapes too', () => {
    const r = getComponent({ name: 'select', include: ['style'] }) as any;
    const shape = r.style.cells
      .flatMap((c: any) => Object.values(c.props))
      .find((v: any) => v.shape === 'inset-ring');
    expect(shape.color.cssVar ?? shape.width.cssVar).toMatch(/^--ds-/);
  });

  it('returns only one component for a dotted name', () => {
    const r = getComponent({ name: 'accordion.trigger', include: ['props'] }) as any;
    expect(Object.keys(r.components)).toEqual(['Accordion.Trigger']);
  });

  it('keeps gaps as null', () => {
    const r = getComponent({ name: 'use-render' }) as any;
    expect(r.import).toBeNull();
    expect(r.styleSummary).toBeNull();
    expect(r.figma).toBeNull();
  });

  it('fails an unknown name with the closest modules', () => {
    expect(() => getComponent({ name: 'buton' })).toThrow(
      /Closest modules: button.*list_components/,
    );
  });

  it('fails an unknown component, listing the module components', () => {
    expect(() => getComponent({ name: 'Dialog.Nope' })).toThrow(/Dialog\.Popup/);
  });

  it('fails part or state without style in include', () => {
    expect(() => getComponent({ name: 'button', part: 'root' })).toThrow(/include: \["style"\]/);
  });

  it('fails a part the module does not have, listing its parts', () => {
    expect(() => getComponent({ name: 'dialog', include: ['style'], part: 'nope' })).toThrow(
      /Its parts: .*popup/,
    );
  });

  it.each(['constructor', '__proto__', 'toString', 'valueOf', 'hasOwnProperty'])(
    'fails %s as an unknown name, not with a TypeError (REL-002)',
    (name) => {
      expect(() => getComponent({ name })).toThrow(/^No module or component is named/);
    },
  );

  it('cuts a long name when the error repeats it (RISK-003)', () => {
    expect(() => getComponent({ name: 'x'.repeat(200) })).toThrow(
      new RegExp(`named "${'x'.repeat(60)}…"`),
    );
  });

  it('reads a blank list_components query as no query (REL-003)', () => {
    const all = listComponents(undefined, 100) as any;
    expect(listComponents('   ', 100)).toEqual(all);
    expect(listComponents('', 100)).toEqual(all);
  });
});
