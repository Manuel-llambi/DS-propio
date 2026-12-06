// Rendered to static markup with react-dom/server, so no DOM environment is needed. What is checked
// is what Avatar.Root writes onto the element: the size attribute and the merged class.
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Avatar } from './Avatar';
import styles from './Avatar.module.css';

function attributesOf(markup: string): Record<string, string> {
  const open = /^<span([^>]*)>/.exec(markup);
  if (!open) throw new Error(`not a <span>: ${markup}`);
  return Object.fromEntries(
    [...open[1]!.matchAll(/([\w-]+)="([^"]*)"/g)].map((m) => [m[1]!, m[2]!]),
  );
}

const render = (element: React.ReactElement) => attributesOf(renderToStaticMarkup(element));

describe('Avatar.Root', () => {
  it('sets the size attribute to its default', () => {
    expect(render(<Avatar.Root />)['data-ds-size']).toBe('40');
  });

  it('sets the size attribute to the value passed', () => {
    expect(render(<Avatar.Root size="64" />)['data-ds-size']).toBe('64');
  });

  it('does not forward size as an attribute of its own', () => {
    expect(render(<Avatar.Root size="24" />)).not.toHaveProperty('size');
  });

  it('places a string className after ours', () => {
    expect(render(<Avatar.Root className="theirs" />).class).toBe(`${styles.root} theirs`);
  });
});
