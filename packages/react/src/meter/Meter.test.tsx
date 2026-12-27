// Rendered to static markup with react-dom/server, so no DOM environment is needed. What is checked
// is what Meter.Root writes onto the element: the merged class, and no attribute of our own.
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
  it('writes no level attribute: the indicator colour does not depend on the value', () => {
    expect(render(<Meter.Root value={90} />)).not.toHaveProperty('data-ds-level');
  });

  it('places a string className after ours', () => {
    expect(render(<Meter.Root value={10} className="theirs" />).class).toBe(
      `${styles.root} theirs`,
    );
  });
});
