import type { CSSProperties } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Progress } from './Progress';

const meta: Meta = { title: 'Components/Progress' };
export default meta;

// Figma draws the bar 320 wide, a width with no token; the story stacks the bars in a column with
// `spacing.24` between them and lets them fill it.
const column: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: 'var(--ds-spacing-24)',
};

// Figma's Value axis: 0%, 40%, 100% and Indeterminate (`value={null}`).
const values: { value: number | null; label: string }[] = [
  { value: 0, label: 'Uploading report.pdf' },
  { value: 40, label: 'Uploading report.pdf' },
  { value: 100, label: 'Upload complete' },
  { value: null, label: 'Uploading report.pdf' },
];

export const Values: StoryObj = {
  render: () => (
    <div style={column}>
      {values.map(({ value, label }) => (
        <Progress.Root key={String(value)} value={value}>
          <Progress.Label>{label}</Progress.Label>
          <Progress.Value />
          <Progress.Track>
            <Progress.Indicator />
          </Progress.Track>
        </Progress.Root>
      ))}
    </div>
  ),
};
