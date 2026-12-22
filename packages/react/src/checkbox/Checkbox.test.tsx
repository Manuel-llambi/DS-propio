// Rendered to static markup with react-dom/server, so no DOM environment is needed. What is checked
// is what Checkbox.Root writes onto the element: the size attribute and the merged class. The ref is
// checked on the element the wrapper creates, since there is no DOM to mount it on.
import { createRef, type ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Checkbox } from './Checkbox';
import styles from './Checkbox.module.css';

function attributesOf(markup: string): Record<string, string> {
  const open = /^<span([^>]*)>/.exec(markup);
  if (!open) throw new Error(`not a <span>: ${markup}`);
  return Object.fromEntries(
    [...open[1]!.matchAll(/([\w-]+)="([^"]*)"/g)].map((m) => [m[1]!, m[2]!]),
  );
}

const render = (element: React.ReactElement) => attributesOf(renderToStaticMarkup(element));

describe('Checkbox.Root', () => {
  it('sets the size attribute to its default', () => {
    expect(render(<Checkbox.Root />)['data-ds-size']).toBe('md');
  });

  it('sets the size attribute to the value passed', () => {
    expect(render(<Checkbox.Root size="lg" />)['data-ds-size']).toBe('lg');
  });

  it('does not forward size as an attribute of its own', () => {
    expect(render(<Checkbox.Root size="lg" />)).not.toHaveProperty('size');
  });

  it('places a string className after ours', () => {
    expect(render(<Checkbox.Root className="theirs" />).class).toBe(`${styles.root} theirs`);
  });

  it('passes the ref to the styled Base UI part', () => {
    const ref = createRef<HTMLElement>();
    const render = (
      Checkbox.Root as unknown as {
        render: (props: object, ref: unknown) => ReactElement<{ ref?: unknown }>;
      }
    ).render;
    expect(render({ size: 'lg' }, ref).props.ref).toBe(ref);
  });
});
