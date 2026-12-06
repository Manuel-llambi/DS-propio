// Rendered to static markup with react-dom/server, so no DOM environment is needed. What is checked
// is what Toggle writes onto the element: the layout attribute and the merged class.
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Toggle } from './Toggle';
import styles from './Toggle.module.css';

function attributesOf(markup: string): Record<string, string> {
  const open = /^<button([^>]*)>/.exec(markup);
  if (!open) throw new Error(`not a <button>: ${markup}`);
  return Object.fromEntries(
    [...open[1]!.matchAll(/([\w-]+)="([^"]*)"/g)].map((m) => [m[1]!, m[2]!]),
  );
}

const render = (element: React.ReactElement) => attributesOf(renderToStaticMarkup(element));

describe('Toggle', () => {
  it('sets the layout attribute to its default', () => {
    expect(render(<Toggle />)['data-ds-layout']).toBe('icon');
  });

  it('sets the layout attribute to the value passed', () => {
    expect(render(<Toggle layout="label" />)['data-ds-layout']).toBe('label');
  });

  it('does not forward layout as an attribute of its own', () => {
    expect(render(<Toggle layout="label" />)).not.toHaveProperty('layout');
  });

  it('places a string className after ours', () => {
    expect(render(<Toggle className="theirs" />).class).toBe(`${styles.root} theirs`);
  });
});
