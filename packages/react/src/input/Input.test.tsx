// Rendered to static markup with react-dom/server, so no DOM environment is needed. What is checked
// is what the component writes: the wrapper's data attribute, the icon, and the input's class. The
// ref cannot be attached without a DOM, so it is checked on the element tree the component returns.
import { createRef, isValidElement, type ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Input } from './Input';
import styles from './Input.module.css';

function attributesOf(tag: string, markup: string): Record<string, string> {
  const open = new RegExp(`<${tag}([^>]*)>`).exec(markup);
  if (!open) throw new Error(`no <${tag}>: ${markup}`);
  return Object.fromEntries(
    [...open[1]!.matchAll(/([\w-]+)="([^"]*)"/g)].map((m) => [m[1]!, m[2]!]),
  );
}

const Icon = () => <svg data-testid="icon" />;

describe('Input', () => {
  it('renders a wrapper with our class and data-ds-icon="none" by default', () => {
    const markup = renderToStaticMarkup(<Input />);
    expect(markup.startsWith('<span')).toBe(true);
    const wrapper = attributesOf('span', markup);
    expect(wrapper.class).toBe(styles.root);
    expect(wrapper['data-ds-icon']).toBe('none');
    expect(markup).not.toContain('aria-hidden');
  });

  it('sets data-ds-icon="leading" and renders the icon hidden, before the input', () => {
    const markup = renderToStaticMarkup(<Input leadingIcon={<Icon />} />);
    expect(attributesOf('span', markup)['data-ds-icon']).toBe('leading');
    expect(markup).toMatch(
      new RegExp(
        `<span class="${styles.icon}" aria-hidden="true"><svg data-testid="icon"></svg></span><input`,
      ),
    );
  });

  it('does not forward leadingIcon as an attribute of its own', () => {
    const input = attributesOf('input', renderToStaticMarkup(<Input leadingIcon={<Icon />} />));
    expect(input).not.toHaveProperty('leadingIcon');
    expect(input).not.toHaveProperty('leadingicon');
  });

  it('passes Base UI props to the input, not the wrapper', () => {
    const markup = renderToStaticMarkup(<Input placeholder="Search" disabled />);
    const input = attributesOf('input', markup);
    expect(input.placeholder).toBe('Search');
    expect(input).toHaveProperty('data-disabled');
    expect(attributesOf('span', markup)).not.toHaveProperty('data-disabled');
  });

  it('places a string className after ours, on the input', () => {
    const markup = renderToStaticMarkup(<Input className="theirs" />);
    expect(attributesOf('input', markup).class).toBe(`${styles.input} theirs`);
    expect(attributesOf('span', markup).class).toBe(styles.root);
  });

  it('calls a className function with the state and places its result after ours', () => {
    const markup = renderToStaticMarkup(
      <Input disabled className={(state) => (state.disabled ? 'off' : 'on')} />,
    );
    expect(attributesOf('input', markup).class).toBe(`${styles.input} off`);
  });

  it('gives the ref to the input element, not the wrapper', () => {
    const ref = createRef<HTMLElement>();
    const render = (Input as unknown as { render: (props: object, ref: unknown) => ReactElement })
      .render;
    const wrapper = render({}, ref) as ReactElement<{ children: unknown[]; ref?: unknown }>;
    expect(wrapper.type).toBe('span');
    expect(wrapper.props.ref).toBeUndefined();
    const input = wrapper.props.children.find((child): child is ReactElement<{ ref?: unknown }> =>
      isValidElement(child),
    );
    expect(input?.props.ref).toBe(ref);
  });
});
