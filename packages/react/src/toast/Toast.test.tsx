// Rendered to static markup with react-dom/server, so no DOM environment is needed. Base UI's toast
// root needs a toast manager and a toast object, so Base UI's Root is replaced by a plain <div>:
// what is checked is what our wrapper writes, the appearance attribute and the class.
import { forwardRef, type ComponentProps } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

vi.mock('@base-ui/react/toast', async (importOriginal) => {
  const original = await importOriginal<typeof import('@base-ui/react/toast')>();
  const Root = forwardRef<HTMLDivElement, ComponentProps<'div'> & { toast?: unknown }>(
    function Root({ toast: _toast, ...props }, ref) {
      return <div role="status" {...props} ref={ref} />;
    },
  );
  return { ...original, Toast: { ...original.Toast, Root } };
});

import { Toast, type ToastRootAppearance } from './Toast';
import styles from './Toast.module.css';

const toast = { id: 'toast', title: 'Title' } as Toast.Root.ToastObject;

function rootAttributes(
  appearance?: ToastRootAppearance,
  className?: string,
): Record<string, string> {
  const markup = renderToStaticMarkup(
    <Toast.Root toast={toast} appearance={appearance} className={className}>
      Content
    </Toast.Root>,
  );
  const open = /<div([^>]*role="status"[^>]*)>/.exec(markup);
  if (!open) throw new Error(`no toast root in: ${markup}`);
  return Object.fromEntries(
    [...open[1]!.matchAll(/([\w-]+)="([^"]*)"/g)].map((m) => [m[1]!, m[2]!]),
  );
}

describe('Toast.Root', () => {
  it('sets the appearance attribute to its default', () => {
    expect(rootAttributes()['data-ds-appearance']).toBe('default');
  });

  it('sets the appearance attribute to the value passed', () => {
    expect(rootAttributes('card')['data-ds-appearance']).toBe('card');
  });

  it('does not forward appearance as an attribute of its own', () => {
    expect(rootAttributes('card')).not.toHaveProperty('appearance');
  });

  it('places a string className after ours', () => {
    expect(rootAttributes(undefined, 'theirs').class).toBe(`${styles.root} theirs`);
  });
});
