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

// Every size side by side, without and with a leading icon, so each page shows the whole matrix.
const allSizes: Story = {
  argTypes: { size: { control: false } },
  render: ({ children, ...args }) => (
    <div style={{ display: 'grid', gap: '1rem', justifyItems: 'start' }}>
      {[false, true].map((withIcon) => (
        <div key={String(withIcon)} style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          {sizes.map((size) => (
            <Button key={size} {...args} size={size as ButtonSize}>
              {withIcon && <PlusIcon aria-hidden />}
              {children}
            </Button>
          ))}
        </div>
      ))}
    </div>
  ),
};

// Hover, pressed and focus are interaction states: hover it, press it, or tab to it.
export const Default: Story = {};

export const Primary: Story = { ...allSizes, args: { variant: 'primary' } };
export const Secondary: Story = { ...allSizes, args: { variant: 'secondary' } };
export const Outline: Story = { ...allSizes, args: { variant: 'outline' } };
export const Ghost: Story = { ...allSizes, args: { variant: 'ghost' } };
export const Danger: Story = { ...allSizes, args: { variant: 'danger' } };

export const Disabled: Story = { ...allSizes, args: { disabled: true } };
