import type { Meta, StoryObj } from '@storybook/react-vite';
import { PlusIcon } from 'lucide-react';
import { Button, type ButtonSize, type ButtonVariant } from './Button';

// Keyed by the union types, so a value added to or removed from a prop fails typecheck here
// instead of leaving the control stale.
const variants = Object.keys({
  primary: 0,
  secondary: 0,
  outline: 0,
  ghost: 0,
  danger: 0,
} satisfies Record<ButtonVariant, 0>);
const sizes = Object.keys({ sm: 0, md: 0, lg: 0 } satisfies Record<ButtonSize, 0>);

const meta = {
  title: 'Components/Button',
  component: Button,
  args: { children: 'Button' },
  argTypes: {
    variant: { control: 'select', options: variants },
    size: { control: 'inline-radio', options: sizes },
  },
} satisfies Meta<typeof Button>;
export default meta;

type Story = StoryObj<typeof meta>;

// Hover, pressed and focus are interaction states: hover it, press it, or tab to it.
export const Default: Story = {};

export const Primary: Story = { args: { variant: 'primary' } };
export const Secondary: Story = { args: { variant: 'secondary' } };
export const Outline: Story = { args: { variant: 'outline' } };
export const Ghost: Story = { args: { variant: 'ghost' } };
export const Danger: Story = { args: { variant: 'danger' } };

export const Small: Story = { args: { size: 'sm' } };
export const Medium: Story = { args: { size: 'md' } };
export const Large: Story = { args: { size: 'lg' } };

export const WithIcon: Story = {
  render: (args) => (
    <Button {...args}>
      <PlusIcon aria-hidden />
      Button
    </Button>
  ),
};

export const Disabled: Story = { args: { disabled: true } };
