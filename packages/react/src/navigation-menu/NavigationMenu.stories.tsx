import type { CSSProperties } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { ChevronDownIcon } from 'lucide-react';
import { NavigationMenu } from './NavigationMenu';

const meta: Meta = { title: 'Components/NavigationMenu' };
export default meta;

// Figma's "Open navigation": two triggers and a link in the list, and a panel of four link cards in
// two columns. The grid and the description are the consumer's markup; Base UI has no part for them.
const grid: CSSProperties = {
  display: 'grid',
  gridTemplateColumns: 'repeat(2, max-content)',
  gap: 'var(--ds-spacing-4) var(--ds-spacing-8)',
  margin: 0,
  padding: 0,
  listStyle: 'none',
};

const description: CSSProperties = {
  color: 'var(--ds-color-text-muted)',
  fontSize: 'var(--ds-font-size-12)',
  fontWeight: 'var(--ds-font-weight-400)',
  lineHeight: 'var(--ds-line-height-16)',
};

const products = [
  ['Analytics', 'Traffic, funnels and retention.'],
  ['Automations', 'Rules that run on every event.'],
  ['Reports', 'Scheduled exports to your inbox.'],
  ['Integrations', 'Connect the tools you already use.'],
];

const solutions = [
  ['Startups', 'Everything you need to launch.'],
  ['Enterprise', 'Controls and support at scale.'],
];

function Cards({ links }: { links: string[][] }) {
  return (
    <ul style={grid}>
      {links.map(([title, text]) => (
        <li key={title}>
          <NavigationMenu.Link href="#">
            {title}
            <span style={description}>{text}</span>
          </NavigationMenu.Link>
        </li>
      ))}
    </ul>
  );
}

export const Default: StoryObj = {
  render: () => (
    <NavigationMenu.Root defaultValue="products">
      <NavigationMenu.List>
        <NavigationMenu.Item value="products">
          <NavigationMenu.Trigger>
            Products
            <NavigationMenu.Icon>
              <ChevronDownIcon aria-hidden />
            </NavigationMenu.Icon>
          </NavigationMenu.Trigger>
          <NavigationMenu.Content>
            <Cards links={products} />
          </NavigationMenu.Content>
        </NavigationMenu.Item>
        <NavigationMenu.Item value="solutions">
          <NavigationMenu.Trigger>
            Solutions
            <NavigationMenu.Icon>
              <ChevronDownIcon aria-hidden />
            </NavigationMenu.Icon>
          </NavigationMenu.Trigger>
          <NavigationMenu.Content>
            <Cards links={solutions} />
          </NavigationMenu.Content>
        </NavigationMenu.Item>
        <NavigationMenu.Item>
          <NavigationMenu.Link href="#">Pricing</NavigationMenu.Link>
        </NavigationMenu.Item>
      </NavigationMenu.List>
      <NavigationMenu.Portal>
        {/* Figma separates the list from the panel by `spacing.4`. */}
        <NavigationMenu.Positioner sideOffset={4} align="start">
          <NavigationMenu.Popup>
            <NavigationMenu.Viewport />
          </NavigationMenu.Popup>
        </NavigationMenu.Positioner>
      </NavigationMenu.Portal>
    </NavigationMenu.Root>
  ),
};
