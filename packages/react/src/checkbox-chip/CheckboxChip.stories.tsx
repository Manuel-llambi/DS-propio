import type { Meta, StoryObj } from '@storybook/react-vite';
import { CheckboxChip } from './CheckboxChip';

const meta = {
  title: 'Components/CheckboxChip',
  component: CheckboxChip,
  args: { children: 'Drink water' },
} satisfies Meta<typeof CheckboxChip>;
export default meta;

type Story = StoryObj<typeof meta>;

// Click anywhere on the pill to toggle it, or tab to it and press Space. Focus is an interaction
// state; hover is not decided (ADR 0019).
export const Unchecked: Story = {};

export const Checked: Story = { args: { defaultChecked: true } };

const row = { display: 'flex', gap: 'var(--ds-spacing-12)' };

export const Disabled: Story = {
  render: (args) => (
    <div style={row}>
      <CheckboxChip {...args} disabled />
      <CheckboxChip {...args} disabled defaultChecked />
    </div>
  ),
};
