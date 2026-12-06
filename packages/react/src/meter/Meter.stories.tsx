import type { Meta, StoryObj } from '@storybook/react-vite';
import { Meter, type MeterLevel } from './Meter';

const meta: Meta = { title: 'Components/Meter' };
export default meta;

const levels: { level: MeterLevel; value: number }[] = [
  { level: 'low', value: 32 },
  { level: 'medium', value: 68 },
  { level: 'high', value: 92 },
];

const column = { display: 'flex', flexDirection: 'column' as const, gap: 'var(--ds-spacing-24)' };

export const Levels: StoryObj = {
  render: () => (
    <div style={column}>
      {levels.map(({ level, value }) => (
        <Meter.Root key={level} level={level} value={value} style={{ width: 320 }}>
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
