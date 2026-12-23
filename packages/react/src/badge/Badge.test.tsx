// Rendered to static markup with react-dom/server, so no DOM environment is needed, as in
// Card.test.tsx. What is checked is what the module writes (ADR 0022): a <span> by default with our
// class, `data-ds-icon` always set, the icon hidden and before the text, the element `render` asks
// for, and no role or live region. The ref is checked by calling the ref the rendered element
// carries, since there is no DOM to mount it on.
import { createRef, type ReactElement, type Ref } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { Badge } from './Badge';
import styles from './Badge.module.css';

const Icon = () => <svg data-testid="icon" />;

function attributesOf(tag: string, markup: string): Record<string, string> {
  const open = new RegExp(`^<${tag}(\\s[^>]*)?>`).exec(markup);
  if (!open) throw new Error(`not a <${tag}>: ${markup}`);
  return Object.fromEntries(
    [...(open[1] ?? '').matchAll(/([\w-]+)(?:="([^"]*)")?/g)].map((m) => [m[1]!, m[2] ?? '']),
  );
}

describe('Badge', () => {
  it('renders a <span> with our class by default', () => {
    const markup = renderToStaticMarkup(<Badge>Floor 3</Badge>);
    expect(attributesOf('span', markup).class).toBe(styles.root);
  });

  it('renders its children', () => {
    const markup = renderToStaticMarkup(<Badge>Floor 3</Badge>);
    expect(markup).toMatch(/^<span[^>]*>Floor 3<\/span>$/);
  });

  it('sets data-ds-icon="none" when there is no icon', () => {
    for (const icon of [undefined, null, false]) {
      const attributes = attributesOf(
        'span',
        renderToStaticMarkup(<Badge icon={icon}>Floor 3</Badge>),
      );
      expect(attributes['data-ds-icon']).toBe('none');
    }
  });

  it('sets data-ds-icon="leading" and renders the icon hidden, before the text', () => {
    const markup = renderToStaticMarkup(<Badge icon={<Icon />}>Floor 3</Badge>);
    expect(attributesOf('span', markup)['data-ds-icon']).toBe('leading');
    expect(markup).toContain(
      `<span class="${styles.icon}" aria-hidden="true"><svg data-testid="icon"></svg></span>Floor 3</span>`,
    );
  });

  it('does not forward icon as an attribute of its own', () => {
    const attributes = attributesOf(
      'span',
      renderToStaticMarkup(<Badge icon={<Icon />}>Floor 3</Badge>),
    );
    expect(attributes).not.toHaveProperty('icon');
  });

  it('gives the badge no role and no aria attribute', () => {
    const attributes = attributesOf(
      'span',
      renderToStaticMarkup(<Badge icon={<Icon />}>Floor 3</Badge>),
    );
    expect(
      Object.keys(attributes).filter((name) => name === 'role' || name.startsWith('aria-')),
    ).toEqual([]);
  });

  it('renders the element passed to render, with the same class and attributes', () => {
    const markup = renderToStaticMarkup(
      <Badge render={<strong />} icon={<Icon />}>
        Floor 3
      </Badge>,
    );
    const attributes = attributesOf('strong', markup);
    expect(attributes.class).toBe(styles.root);
    expect(attributes['data-ds-icon']).toBe('leading');
    expect(markup).toMatch(
      /aria-hidden="true"><svg data-testid="icon"><\/svg><\/span>Floor 3<\/strong>$/,
    );
  });

  it('places a className after ours', () => {
    const attributes = attributesOf(
      'span',
      renderToStaticMarkup(<Badge className="theirs">Floor 3</Badge>),
    );
    expect(attributes.class).toBe(`${styles.root} theirs`);
  });

  it('passes other props to the element', () => {
    const attributes = attributesOf(
      'span',
      renderToStaticMarkup(
        <Badge id="badge" style={{ marginInline: 0 }}>
          Floor 3
        </Badge>,
      ),
    );
    expect(attributes.id).toBe('badge');
    expect(attributes.style).toBe('margin-inline:0');
  });

  it('gives the ref to the rendered element', () => {
    // `useRender` merges refs only when `document` exists (it skips them on the server), so the test
    // stands one in, calls the render function inside a component (it is a hook) and calls the ref
    // the returned element carries.
    vi.stubGlobal('document', {});
    try {
      const ref = createRef<HTMLElement>();
      let element: ReactElement<{ ref?: Ref<HTMLElement> }> | undefined;
      const render = (Badge as unknown as { render: (props: object, ref: unknown) => ReactElement })
        .render;
      function Probe() {
        element = render({ children: 'Floor 3' }, ref) as typeof element;
        return null;
      }
      renderToStaticMarkup(<Probe />);
      const merged = element?.props.ref;
      expect(typeof merged).toBe('function');
      const node = {} as HTMLElement;
      (merged as (node: HTMLElement) => void)(node);
      expect(ref.current).toBe(node);
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
