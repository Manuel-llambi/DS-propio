// Rendered to static markup with react-dom/server, so no DOM environment is needed. What is checked
// is what CheckboxGroup writes onto the element: the orientation attribute and the merged class.
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { CheckboxGroup } from './CheckboxGroup';
import styles from './CheckboxGroup.module.css';

function attributesOf(markup: string): Record<string, string> {
  const open = /^<div([^>]*)>/.exec(markup);
  if (!open) throw new Error(`not a <div>: ${markup}`);
  return Object.fromEntries(
    [...open[1]!.matchAll(/([\w-]+)="([^"]*)"/g)].map((m) => [m[1]!, m[2]!]),
  );
}

const render = (element: React.ReactElement) => attributesOf(renderToStaticMarkup(element));

describe('CheckboxGroup', () => {
  it('sets the orientation attribute to its default', () => {
    expect(render(<CheckboxGroup />)['data-ds-orientation']).toBe('vertical');
  });

  it('sets the orientation attribute to the value passed', () => {
    expect(render(<CheckboxGroup orientation="horizontal" />)['data-ds-orientation']).toBe(
      'horizontal',
    );
  });

  it('does not forward orientation as an attribute of its own', () => {
    expect(render(<CheckboxGroup orientation="horizontal" />)).not.toHaveProperty('orientation');
  });

  it('places a string className after ours', () => {
    expect(render(<CheckboxGroup className="theirs" />).class).toBe(`${styles.root} theirs`);
  });
});
