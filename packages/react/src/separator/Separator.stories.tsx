import type { CSSProperties } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Separator } from './Separator';

const meta: Meta = { title: 'Components/Separator' };
export default meta;

// Figma's "In use": the space around a separator is its container's gap, `spacing.12`.
const text: CSSProperties = {
  margin: 0,
  color: 'var(--ds-color-text-default)',
  fontSize: 'var(--ds-font-size-14)',
  lineHeight: 'var(--ds-line-height-20)',
};
const column: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: 'var(--ds-spacing-12)',
};
const row: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 'var(--ds-spacing-12)',
};

export const Horizontal: StoryObj = {
  render: () => (
    <div style={column}>
      <p style={text}>Above</p>
      <Separator />
      <p style={text}>Below</p>
    </div>
  ),
};

export const Vertical: StoryObj = {
  render: () => (
    <div style={row}>
      <a href="#" style={text}>
        Docs
      </a>
      <Separator orientation="vertical" />
      <a href="#" style={text}>
        Blog
      </a>
      <Separator orientation="vertical" />
      <a href="#" style={text}>
        Changelog
      </a>
    </div>
  ),
};
