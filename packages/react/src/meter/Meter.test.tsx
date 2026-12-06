// Rendered to static markup with react-dom/server, so no DOM environment is needed. What is checked
// is what Meter.Root writes onto the element: the level attribute and the merged class.
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Meter } from './Meter';
import styles from './Meter.module.css';

function attributesOf(markup: string): Record<string, string> {
  const open = /^<div([^>]*)>/.exec(markup);
  if (!open) throw new Error(`not a <div>: ${markup}`);
  return Object.fromEntries(
    [...open[1]!.matchAll(/([\w-]+)="([^"]*)"/g)].map((m) => [m[1]!, m[2]!]),
  );
}

const render = (element: React.ReactElement) => attributesOf(renderToStaticMarkup(element));

describe('Meter.Root', () => {
  it('sets the level attribute to its default', () => {
    expect(render(<Meter.Root value={10} />)['data-ds-level']).toBe('low');
  });

  it('sets the level attribute to the value passed', () => {
    expect(render(<Meter.Root value={90} level="high" />)['data-ds-level']).toBe('high');
  });

  it('does not forward level as an attribute of its own', () => {
    expect(render(<Meter.Root value={50} level="medium" />)).not.toHaveProperty('level');
  });

  it('places a string className after ours', () => {
    expect(render(<Meter.Root value={10} className="theirs" />).class).toBe(
      `${styles.root} theirs`,
    );
  });
});
