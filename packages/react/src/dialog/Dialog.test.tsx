// Rendered to static markup with react-dom/server, so no DOM environment is needed. Base UI's popup
// only renders inside a portal, which static markup does not run, so Base UI's Popup is replaced by
// a plain <div>: what is checked is what our wrapper writes, the size attribute and the class.
import { forwardRef, type ComponentProps } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

vi.mock('@base-ui/react/dialog', async (importOriginal) => {
  const original = await importOriginal<typeof import('@base-ui/react/dialog')>();
  const Popup = forwardRef<HTMLDivElement, ComponentProps<'div'>>(function Popup(props, ref) {
    return <div role="dialog" {...props} ref={ref} />;
  });
  return { ...original, Dialog: { ...original.Dialog, Popup } };
});

import { Dialog, type DialogPopupSize } from './Dialog';
import styles from './Dialog.module.css';

function popupAttributes(size?: DialogPopupSize, className?: string): Record<string, string> {
  const markup = renderToStaticMarkup(
    <Dialog.Popup size={size} className={className}>
      Content
    </Dialog.Popup>,
  );
  const open = /<div([^>]*role="dialog"[^>]*)>/.exec(markup);
  if (!open) throw new Error(`no dialog popup in: ${markup}`);
  return Object.fromEntries(
    [...open[1]!.matchAll(/([\w-]+)="([^"]*)"/g)].map((m) => [m[1]!, m[2]!]),
  );
}

describe('Dialog.Popup', () => {
  it('sets the size attribute to its default', () => {
    expect(popupAttributes()['data-ds-size']).toBe('md');
  });

  it('sets the size attribute to the value passed', () => {
    expect(popupAttributes('sm')['data-ds-size']).toBe('sm');
  });

  it('does not forward size as an attribute of its own', () => {
    expect(popupAttributes('sm')).not.toHaveProperty('size');
  });

  it('places a string className after ours', () => {
    expect(popupAttributes(undefined, 'theirs').class).toBe(`${styles.popup} theirs`);
  });
});
