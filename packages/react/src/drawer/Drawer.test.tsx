// Rendered to static markup with react-dom/server, so no DOM environment is needed, as in
// Card.test.tsx. What is checked is what our two parts write: `Drawer.Grabber` (ADR 0023), a
// decorative <div> hidden from assistive technology with no role and no focus, and `Drawer.Header`
// (ADR 0024), a <div> row that renders its children in the order the consumer writes them. Both take
// `render`, `className` and the HTML props, with our class first. The layout itself is CSS, which
// static markup cannot observe; the style contract records it.
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Drawer } from './Drawer';
import styles from './Drawer.module.css';

function attributesOf(tag: string, markup: string): Record<string, string> {
  const open = new RegExp(`^<${tag}(\\s[^>]*)?>`).exec(markup);
  if (!open) throw new Error(`not a <${tag}>: ${markup}`);
  return Object.fromEntries(
    [...(open[1] ?? '').matchAll(/([\w-]+)(?:="([^"]*)")?/g)].map((m) => [m[1]!, m[2] ?? '']),
  );
}

const parts = [
  ['Grabber', Drawer.Grabber, styles.grabber],
  ['Header', Drawer.Header, styles.header],
] as const;

describe.each(parts)('Drawer.%s', (name, Part, ownClass) => {
  it('has a class of its own', () => {
    expect(ownClass).toBeTruthy();
    expect(ownClass).not.toBe(styles.popup);
  });

  it('renders a <div> with its class by default', () => {
    expect(attributesOf('div', renderToStaticMarkup(<Part />)).class).toBe(ownClass);
  });

  it('renders the element passed to render, with the same class', () => {
    const markup = renderToStaticMarkup(<Part render={<section />} />);
    expect(attributesOf('section', markup).class).toBe(ownClass);
  });

  it('places a className after its own and passes other props to the element', () => {
    const attributes = attributesOf(
      'div',
      renderToStaticMarkup(<Part className="theirs" id="part" />),
    );
    expect(attributes.class).toBe(`${ownClass} theirs`);
    expect(attributes.id).toBe('part');
  });

  it('adds no role, tab stop or data attribute', () => {
    const attributes = attributesOf('div', renderToStaticMarkup(<Part />));
    expect(
      Object.keys(attributes).filter(
        (n) => n === 'role' || n === 'tabindex' || n.startsWith('data-'),
      ),
    ).toEqual([]);
  });

  it('is named for the devtools', () => {
    expect(Part.displayName).toBe(`Drawer.${name}`);
  });
});

describe('Drawer.Grabber', () => {
  it('is hidden from assistive technology', () => {
    const attributes = attributesOf('div', renderToStaticMarkup(<Drawer.Grabber />));
    expect(attributes['aria-hidden']).toBe('true');
  });

  it('stays hidden whatever is passed', () => {
    const attributes = attributesOf(
      'div',
      renderToStaticMarkup(<Drawer.Grabber aria-hidden={false} />),
    );
    expect(attributes['aria-hidden']).toBe('true');
  });

  it("is not Base UI's Handle, which stays re-exported", () => {
    expect(Drawer.Grabber).not.toBe(Drawer.Handle);
    expect(Drawer.Handle).toBeDefined();
  });
});

describe('Drawer.Header', () => {
  it('renders its children in the order they are written', () => {
    const markup = renderToStaticMarkup(
      <Drawer.Header>
        <h2>Buildings</h2>
        <p>Nearby</p>
        <span>1 building</span>
      </Drawer.Header>,
    );
    expect(markup).toMatch(
      /^<div[^>]*><h2>Buildings<\/h2><p>Nearby<\/p><span>1 building<\/span><\/div>$/,
    );
  });

  it('adds no aria attribute: it is not a button and has no state', () => {
    const attributes = attributesOf('div', renderToStaticMarkup(<Drawer.Header />));
    expect(Object.keys(attributes).filter((n) => n.startsWith('aria-'))).toEqual([]);
  });
});
