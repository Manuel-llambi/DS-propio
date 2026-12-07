import type { CSSProperties } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Tabs } from './Tabs';

const meta: Meta = { title: 'Components/Tabs' };
export default meta;

// The panel's heading and paragraph are drawn in Figma but are the consumer's markup, so this story
// lays them out with tokens.
const panel: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: 'var(--ds-spacing-8)',
};
const heading: CSSProperties = {
  margin: 0,
  color: 'var(--ds-color-text-default)',
  fontSize: 'var(--ds-font-size-16)',
  fontWeight: 'var(--ds-font-weight-600)',
  lineHeight: 'var(--ds-line-height-24)',
};
const body: CSSProperties = {
  margin: 0,
  color: 'var(--ds-color-text-muted)',
  fontSize: 'var(--ds-font-size-14)',
  fontWeight: 'var(--ds-font-weight-400)',
  lineHeight: 'var(--ds-line-height-20)',
};

const tabs = [
  {
    value: 'overview',
    label: 'Overview',
    text: 'A summary of the project: owners, status and dates.',
  },
  { value: 'activity', label: 'Activity', text: 'Every change made to the project, newest first.' },
  { value: 'settings', label: 'Settings', text: 'Who can see the project and how it is shared.' },
];

// Figma's "Tabs with panel": Overview selected, then two tabs and a disabled one.
export const Default: StoryObj = {
  render: () => (
    <Tabs.Root defaultValue="overview">
      <Tabs.List>
        {tabs.map(({ value, label }) => (
          <Tabs.Tab key={value} value={value}>
            {label}
          </Tabs.Tab>
        ))}
        <Tabs.Tab value="billing" disabled>
          Billing
        </Tabs.Tab>
        <Tabs.Indicator />
      </Tabs.List>
      {tabs.map(({ value, label, text }) => (
        <Tabs.Panel key={value} value={value}>
          {/* The layout sits on an inner element: an inline `display` on the panel would override
              the `hidden` attribute Base UI puts on inactive panels. */}
          <div style={panel}>
            <h3 style={heading}>{label}</h3>
            <p style={body}>{text}</p>
          </div>
        </Tabs.Panel>
      ))}
    </Tabs.Root>
  ),
};
