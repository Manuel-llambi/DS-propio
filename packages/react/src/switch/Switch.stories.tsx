import type { Meta, StoryObj } from '@storybook/react-vite';
import { Switch } from './Switch';

const meta: Meta = { title: 'Components/Switch' };
export default meta;

// The label is the consumer's element. Figma lays it out 8 from the switch, in 14/20 `text.default`.
const label = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: 'var(--ds-spacing-8)',
  color: 'var(--ds-color-text-default)',
  fontFamily: 'var(--ds-font-family-sans)',
  fontSize: 'var(--ds-font-size-14)',
  lineHeight: 'var(--ds-line-height-20)',
};
const column = { display: 'flex', flexDirection: 'column' as const, gap: 'var(--ds-spacing-12)' };

const states = [
  { name: 'Off', props: {} },
  { name: 'On', props: { defaultChecked: true } },
  { name: 'Off, disabled', props: { disabled: true } },
  { name: 'On, disabled', props: { defaultChecked: true, disabled: true } },
];

export const Default: StoryObj = {
  render: () => (
    <div style={column}>
      {states.map(({ name, props }) => (
        <label key={name} style={label}>
          <Switch.Root {...props}>
            <Switch.Thumb />
          </Switch.Root>
          {name}
        </label>
      ))}
    </div>
  ),
};
