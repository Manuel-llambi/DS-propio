// Rendered to static markup with react-dom/server, so no DOM environment is needed, as in
// TextArea.test.tsx. What is checked is what the module writes (ADR 0019): a <label> with our class
// that wraps Base UI's `Checkbox.Root` and the label text, the state on the box and not on the pill,
// and the check only when checked. Toggling by a click on the pill is the browser's <label>
// behaviour and is not checked here: there is no DOM. The ref is checked on the element tree.
import { createRef, isValidElement, type ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { CheckboxChip } from './CheckboxChip';
import styles from './CheckboxChip.module.css';

function attributesOf(tag: string, markup: string, nth = 0): Record<string, string> {
  const open = [...markup.matchAll(new RegExp(`<${tag}(\\s[^>]*)?>`, 'g'))][nth];
  if (!open) throw new Error(`no <${tag}> #${nth}: ${markup}`);
  return Object.fromEntries(
    [...(open[1] ?? '').matchAll(/([\w-]+)(?:="([^"]*)")?/g)].map((m) => [m[1]!, m[2] ?? '']),
  );
}

// The box is the first <span> inside the label: Base UI's `Checkbox.Root`.
const box = (markup: string) => attributesOf('span', markup);

describe('CheckboxChip', () => {
  it('renders a <label> with our class, and nothing of our own on it', () => {
    const markup = renderToStaticMarkup(<CheckboxChip>Drink water</CheckboxChip>);
    expect(markup.startsWith('<label')).toBe(true);
    expect(attributesOf('label', markup)).toEqual({ class: styles.root });
  });

  it('wraps the box, then the label text', () => {
    const markup = renderToStaticMarkup(<CheckboxChip>Drink water</CheckboxChip>);
    expect(box(markup).class).toBe(styles.box);
    expect(box(markup).role).toBe('checkbox');
    expect(markup).toMatch(/Drink water<\/label>$/);
  });

  it('is unchecked by default, with no check drawn', () => {
    const markup = renderToStaticMarkup(<CheckboxChip>Drink water</CheckboxChip>);
    expect(box(markup)['aria-checked']).toBe('false');
    expect(box(markup)).toHaveProperty('data-unchecked');
    expect(box(markup)).not.toHaveProperty('data-checked');
    expect(markup).not.toContain('<svg');
  });

  it('sets data-checked on the box when checked, and draws the check hidden', () => {
    const markup = renderToStaticMarkup(<CheckboxChip defaultChecked>Drink water</CheckboxChip>);
    expect(box(markup)['aria-checked']).toBe('true');
    expect(box(markup)).toHaveProperty('data-checked');
    expect(attributesOf('label', markup)).not.toHaveProperty('data-checked');
    expect(attributesOf('span', markup, 1).class).toBe(styles.indicator);
    expect(attributesOf('svg', markup)['aria-hidden']).toBe('true');
  });

  it('sets data-disabled on the box, not on the pill', () => {
    const markup = renderToStaticMarkup(<CheckboxChip disabled>Drink water</CheckboxChip>);
    expect(box(markup)).toHaveProperty('data-disabled');
    expect(attributesOf('label', markup)).not.toHaveProperty('data-disabled');
  });

  it('passes the form props to the hidden input', () => {
    const markup = renderToStaticMarkup(
      <CheckboxChip name="water" value="yes">
        Drink water
      </CheckboxChip>,
    );
    const input = attributesOf('input', markup);
    expect(input.name).toBe('water');
    expect(input.value).toBe('yes');
  });

  it('places a string className after ours, on the box', () => {
    const markup = renderToStaticMarkup(
      <CheckboxChip className="theirs">Drink water</CheckboxChip>,
    );
    expect(box(markup).class).toBe(`${styles.box} theirs`);
    expect(attributesOf('label', markup).class).toBe(styles.root);
  });

  it('calls a className function with the state and places its result after ours', () => {
    const markup = renderToStaticMarkup(
      <CheckboxChip defaultChecked className={(state) => (state.checked ? 'on' : 'off')}>
        Drink water
      </CheckboxChip>,
    );
    expect(box(markup).class).toBe(`${styles.box} on`);
  });

  it('gives the ref to the box, not the label', () => {
    const ref = createRef<HTMLElement>();
    const render = (
      CheckboxChip as unknown as { render: (props: object, ref: unknown) => ReactElement }
    ).render;
    const label = render({ children: 'Drink water' }, ref) as ReactElement<{
      children: unknown[];
      ref?: unknown;
    }>;
    expect(label.type).toBe('label');
    expect(label.props.ref).toBeUndefined();
    const root = label.props.children.find((child): child is ReactElement<{ ref?: unknown }> =>
      isValidElement(child),
    );
    expect(root?.props.ref).toBe(ref);
  });
});
