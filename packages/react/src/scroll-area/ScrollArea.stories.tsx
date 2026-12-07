import type { CSSProperties } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { ScrollArea } from './ScrollArea';

const meta: Meta = { title: 'Components/ScrollArea' };
export default meta;

// Figma draws the box 288 × 200, sizes with no token. The story gives it `size.128` of height, enough
// to scroll, and lets the width follow the rows.
const root: CSSProperties = { height: 'var(--ds-size-128)' };

// The rows are drawn in Figma but are the consumer's markup: 36 high, 12 of side padding, a
// `border.subtle` line below. The first is `text.default`, the rest `text.muted`.
const row: CSSProperties = {
  boxSizing: 'border-box',
  display: 'flex',
  alignItems: 'center',
  height: 'var(--ds-size-36)',
  padding: '0 var(--ds-spacing-12)',
  borderBottom: 'var(--ds-border-width-1) solid var(--ds-color-border-subtle)',
  color: 'var(--ds-color-text-muted)',
  fontSize: 'var(--ds-font-size-14)',
  lineHeight: 'var(--ds-line-height-20)',
};
const firstRow: CSSProperties = { ...row, color: 'var(--ds-color-text-default)' };

const releases = Array.from({ length: 9 }, (_, index) => `Release v1.${index + 1}.0`);

export const Default: StoryObj = {
  render: () => (
    <ScrollArea.Root style={root}>
      <ScrollArea.Viewport>
        <ScrollArea.Content>
          {releases.map((release, index) => (
            <div key={release} style={index === 0 ? firstRow : row}>
              {release}
            </div>
          ))}
        </ScrollArea.Content>
      </ScrollArea.Viewport>
      <ScrollArea.Scrollbar>
        <ScrollArea.Thumb />
      </ScrollArea.Scrollbar>
    </ScrollArea.Root>
  ),
};
