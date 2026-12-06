// Rendered to static markup with react-dom/server, so no DOM environment is needed. A Menu.Item reads
// Menu.Root's context, so the test renders it directly inside a Root and reads the item's element.
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Menu, type MenuItemVariant } from './Menu';
import styles from './Menu.module.css';

function itemAttributes(variant?: MenuItemVariant, className?: string): Record<string, string> {
  const markup = renderToStaticMarkup(
    <Menu.Root>
      <Menu.Item variant={variant} className={className}>
        Label
      </Menu.Item>
    </Menu.Root>,
  );
  const open = /<[a-z]+([^>]*role="menuitem"[^>]*)>/.exec(markup);
  if (!open) throw new Error(`no menu item in: ${markup}`);
  return Object.fromEntries(
    [...open[1]!.matchAll(/([\w-]+)="([^"]*)"/g)].map((m) => [m[1]!, m[2]!]),
  );
}

describe('Menu.Item', () => {
  it('sets the variant attribute to its default', () => {
    expect(itemAttributes()['data-ds-variant']).toBe('default');
  });

  it('sets the variant attribute to the value passed', () => {
    expect(itemAttributes('danger')['data-ds-variant']).toBe('danger');
  });

  it('does not forward variant as an attribute of its own', () => {
    expect(itemAttributes('danger')).not.toHaveProperty('variant');
  });

  it('places a string className after ours', () => {
    expect(itemAttributes(undefined, 'theirs').class).toBe(`${styles.item} theirs`);
  });
});
