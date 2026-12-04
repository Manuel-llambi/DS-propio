import type { Meta, StoryObj } from '@storybook/react-vite';
import { SearchIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { Field } from '../field/Field';
import { Input } from './Input';

const meta = {
  title: 'Components/Input',
  component: Input,
  args: { 'aria-label': 'Example input', placeholder: 'Placeholder' },
  argTypes: { leadingIcon: { control: false } },
} satisfies Meta<typeof Input>;
export default meta;

type Story = StoryObj<typeof meta>;

// Without and with a leading icon, stacked, so each state page shows both.
const withAndWithoutIcon = (wrap: (input: ReactNode) => ReactNode = (input) => input): Story => ({
  render: (args) => (
    <div style={{ display: 'grid', gap: '1rem', justifyItems: 'start' }}>
      {wrap(<Input {...args} />)}
      {wrap(<Input {...args} leadingIcon={<SearchIcon />} />)}
    </div>
  ),
});

// Hover and focus are interaction states: hover it, or click or tab into it.
export const Default: Story = withAndWithoutIcon();

export const Filled: Story = {
  ...withAndWithoutIcon(),
  args: { defaultValue: 'jane@example.com' },
};

// Base UI sets `data-invalid` only inside a Field.
export const Invalid: Story = {
  ...withAndWithoutIcon((input) => <Field.Root invalid>{input}</Field.Root>),
  args: { defaultValue: 'jane@example.com' },
};

export const Disabled: Story = { ...withAndWithoutIcon(), args: { disabled: true } };
