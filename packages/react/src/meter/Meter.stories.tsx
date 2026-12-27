import type { CSSProperties } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Meter } from './Meter';

const meta: Meta = { title: 'Components/Meter' };
export default meta;

const column: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: 'var(--ds-spacing-24)',
};

// The indicator is always `color.brand.default`; only its length follows the value.
const values = [0, 32, 68, 100];

export const Values: StoryObj = {
  render: () => (
    <div style={column}>
      {values.map((value) => (
        <Meter.Root key={value} value={value} style={{ width: 320 }}>
          <Meter.Label>Storage</Meter.Label>
          <Meter.Value />
          <Meter.Track>
            <Meter.Indicator />
          </Meter.Track>
        </Meter.Root>
      ))}
    </div>
  ),
};
