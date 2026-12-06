import type { Meta, StoryObj } from '@storybook/react-vite';
import { BoldIcon, EyeIcon } from 'lucide-react';
import { Toggle } from './Toggle';

const meta: Meta = { title: 'Components/Toggle' };
export default meta;

const row = { display: 'flex', alignItems: 'center', gap: 'var(--ds-spacing-12)' };
const column = { display: 'flex', flexDirection: 'column' as const, gap: 'var(--ds-spacing-12)' };

// Off, pressed, disabled, and pressed and disabled.
const states = [
  {},
  { defaultPressed: true },
  { disabled: true },
  { defaultPressed: true, disabled: true },
];

export const Default: StoryObj = {
  render: () => (
    <div style={column}>
      <div style={row}>
        {states.map((props, i) => (
          <Toggle key={i} aria-label="Bold" {...props}>
            <BoldIcon aria-hidden />
          </Toggle>
        ))}
      </div>
      <div style={row}>
        {states.map((props, i) => (
          <Toggle key={i} layout="label" {...props}>
            <EyeIcon aria-hidden />
            Preview
          </Toggle>
        ))}
      </div>
    </div>
  ),
};
