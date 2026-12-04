// Rendered to static markup with react-dom/server, so no DOM environment is needed. What is checked
// is what the component writes onto the element: the two data attributes and the merged class.
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Button } from './Button';
import styles from './Button.module.css';

function attributesOf(markup: string): Record<string, string> {
  const open = /^<button([^>]*)>/.exec(markup);
  if (!open) throw new Error(`not a <button>: ${markup}`);
  return Object.fromEntries(
    [...open[1]!.matchAll(/([\w-]+)="([^"]*)"/g)].map((m) => [m[1]!, m[2]!]),
  );
}

const render = (element: React.ReactElement) => attributesOf(renderToStaticMarkup(element));

describe('Button', () => {
  it('sets the variant and size attributes to their defaults', () => {
    const attributes = render(<Button>Label</Button>);
    expect(attributes['data-ds-variant']).toBe('primary');
    expect(attributes['data-ds-size']).toBe('md');
  });

  it('sets the variant and size attributes to the values passed', () => {
    const attributes = render(
      <Button variant="danger" size="lg">
        Label
      </Button>,
    );
    expect(attributes['data-ds-variant']).toBe('danger');
    expect(attributes['data-ds-size']).toBe('lg');
  });

  it('does not forward variant or size as attributes of their own', () => {
    const attributes = render(
      <Button variant="ghost" size="sm">
        Label
      </Button>,
    );
    expect(attributes).not.toHaveProperty('variant');
    expect(attributes).not.toHaveProperty('size');
  });

  it('places a string className after ours', () => {
    const attributes = render(<Button className="theirs">Label</Button>);
    expect(attributes.class).toBe(`${styles.root} theirs`);
  });

  it('calls a className function with the state and places its result after ours', () => {
    const attributes = render(
      <Button disabled className={(state) => (state.disabled ? 'off' : 'on')}>
        Label
      </Button>,
    );
    expect(attributes.class).toBe(`${styles.root} off`);
  });
});
