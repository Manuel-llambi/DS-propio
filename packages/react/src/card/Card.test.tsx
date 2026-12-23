// Rendered to static markup with react-dom/server, so no DOM environment is needed, as in
// Button.test.tsx. What is checked is what the module writes (ADR 0020): a <div> by default with our
// class, the two data attributes always set, the element `render` asks for, and nothing that would
// give `tone` a meaning to assistive technology. The ref is checked by calling the ref the rendered
// element carries, since there is no DOM to mount it on. The parts (rule 15) are checked the same
// way: a <div> with their own class, `render`, `className` and other props, and the order the
// consumer writes them in.
import { createRef, type ReactElement, type Ref } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { Card } from './Card';
import styles from './Card.module.css';

function attributesOf(tag: string, markup: string): Record<string, string> {
  const open = new RegExp(`^<${tag}(\\s[^>]*)?>`).exec(markup);
  if (!open) throw new Error(`not a <${tag}>: ${markup}`);
  return Object.fromEntries(
    [...(open[1] ?? '').matchAll(/([\w-]+)(?:="([^"]*)")?/g)].map((m) => [m[1]!, m[2] ?? '']),
  );
}

describe('Card', () => {
  it('renders a <div> with our class by default', () => {
    const markup = renderToStaticMarkup(<Card>Content</Card>);
    expect(attributesOf('div', markup).class).toBe(styles.root);
  });

  it('renders its children', () => {
    const markup = renderToStaticMarkup(
      <Card>
        <p>Content</p>
      </Card>,
    );
    expect(markup).toMatch(/^<div[^>]*><p>Content<\/p><\/div>$/);
  });

  it('sets the variant and tone attributes to their defaults', () => {
    const attributes = attributesOf('div', renderToStaticMarkup(<Card>Content</Card>));
    expect(attributes['data-ds-variant']).toBe('outlined');
    expect(attributes['data-ds-tone']).toBe('neutral');
  });

  it.each([
    ['outlined', 'neutral'],
    ['outlined', 'success'],
    ['elevated', 'neutral'],
    ['elevated', 'success'],
  ] as const)('sets variant %s and tone %s to the values passed', (variant, tone) => {
    const attributes = attributesOf(
      'div',
      renderToStaticMarkup(
        <Card variant={variant} tone={tone}>
          Content
        </Card>,
      ),
    );
    expect(attributes['data-ds-variant']).toBe(variant);
    expect(attributes['data-ds-tone']).toBe(tone);
  });

  it('does not forward variant or tone as attributes of their own', () => {
    const attributes = attributesOf(
      'div',
      renderToStaticMarkup(
        <Card variant="elevated" tone="success">
          Content
        </Card>,
      ),
    );
    expect(attributes).not.toHaveProperty('variant');
    expect(attributes).not.toHaveProperty('tone');
  });

  it('gives the tone no role, aria attribute or added content', () => {
    const markup = renderToStaticMarkup(<Card tone="success">Content</Card>);
    const attributes = attributesOf('div', markup);
    expect(
      Object.keys(attributes).filter((name) => name === 'role' || name.startsWith('aria-')),
    ).toEqual([]);
    expect(markup).toMatch(/>Content<\/div>$/);
  });

  it('renders the element passed to render, with the same class and attributes', () => {
    const markup = renderToStaticMarkup(<Card render={<article />}>Content</Card>);
    const attributes = attributesOf('article', markup);
    expect(attributes.class).toBe(styles.root);
    expect(attributes['data-ds-variant']).toBe('outlined');
    expect(attributes['data-ds-tone']).toBe('neutral');
    expect(markup).toMatch(/>Content<\/article>$/);
  });

  it('places a className after ours', () => {
    const attributes = attributesOf(
      'div',
      renderToStaticMarkup(<Card className="theirs">Content</Card>),
    );
    expect(attributes.class).toBe(`${styles.root} theirs`);
  });

  it('passes other props to the element', () => {
    const attributes = attributesOf(
      'div',
      renderToStaticMarkup(
        <Card id="card" style={{ width: '100%' }}>
          Content
        </Card>,
      ),
    );
    expect(attributes.id).toBe('card');
    expect(attributes.style).toBe('width:100%');
  });

  it('gives the ref to the rendered element', () => {
    // `useRender` merges refs only when `document` exists (it skips them on the server), so the test
    // stands one in, calls the render function inside a component (it is a hook) and calls the ref
    // the returned element carries.
    vi.stubGlobal('document', {});
    try {
      const ref = createRef<HTMLElement>();
      let element: ReactElement<{ ref?: Ref<HTMLElement> }> | undefined;
      const render = (Card as unknown as { render: (props: object, ref: unknown) => ReactElement })
        .render;
      function Probe() {
        element = render({ children: 'Content' }, ref) as typeof element;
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

const parts = [
  ['Header', Card.Header, styles.header],
  ['Title', Card.Title, styles.title],
  ['Description', Card.Description, styles.description],
  ['Footer', Card.Footer, styles.footer],
] as const;

describe.each(parts)('Card.%s', (name, Part, ownClass) => {
  it('has a class of its own', () => {
    expect(ownClass).toBeTruthy();
    expect(ownClass).not.toBe(styles.root);
  });

  it('renders a <div> with its class by default', () => {
    const markup = renderToStaticMarkup(<Part>Content</Part>);
    expect(attributesOf('div', markup).class).toBe(ownClass);
    expect(markup).toMatch(/>Content<\/div>$/);
  });

  it('renders the element passed to render, with the same class', () => {
    const markup = renderToStaticMarkup(<Part render={<h3 />}>Content</Part>);
    expect(attributesOf('h3', markup).class).toBe(ownClass);
    expect(markup).toMatch(/>Content<\/h3>$/);
  });

  it('places a className after its own and passes other props to the element', () => {
    const attributes = attributesOf(
      'div',
      renderToStaticMarkup(
        <Part className="theirs" id="part">
          Content
        </Part>,
      ),
    );
    expect(attributes.class).toBe(`${ownClass} theirs`);
    expect(attributes.id).toBe('part');
  });

  it('adds no role, aria attribute or data attribute', () => {
    const attributes = attributesOf('div', renderToStaticMarkup(<Part>Content</Part>));
    expect(
      Object.keys(attributes).filter(
        (n) => n === 'role' || n.startsWith('aria-') || n.startsWith('data-'),
      ),
    ).toEqual([]);
  });

  it('is named for the devtools', () => {
    expect(Part.displayName).toBe(`Card.${name}`);
  });
});

describe('Card with parts', () => {
  it('keeps the card itself unchanged', () => {
    const attributes = attributesOf(
      'article',
      renderToStaticMarkup(
        <Card variant="elevated" tone="success" render={<article />}>
          <Card.Header>
            <Card.Title>Title</Card.Title>
          </Card.Header>
        </Card>,
      ),
    );
    expect(attributes.class).toBe(styles.root);
    expect(attributes['data-ds-variant']).toBe('elevated');
    expect(attributes['data-ds-tone']).toBe('success');
  });

  it('renders the header, the content and the footer in the order written', () => {
    const markup = renderToStaticMarkup(
      <Card>
        <Card.Header>
          <input type="checkbox" />
          <Card.Title render={<h3 />}>Drink water</Card.Title>
          <Card.Description>Eight glasses a day</Card.Description>
          <span>Badge</span>
        </Card.Header>
        <p>Content</p>
        <Card.Footer>
          <button type="button">Action</button>
        </Card.Footer>
      </Card>,
    );
    expect(markup).toBe(
      `<div class="${styles.root}" data-ds-variant="outlined" data-ds-tone="neutral">` +
        `<div class="${styles.header}"><input type="checkbox"/>` +
        `<h3 class="${styles.title}">Drink water</h3>` +
        `<div class="${styles.description}">Eight glasses a day</div>` +
        `<span>Badge</span></div>` +
        `<p>Content</p>` +
        `<div class="${styles.footer}"><button type="button">Action</button></div>` +
        `</div>`,
    );
  });
});
