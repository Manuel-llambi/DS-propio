import type { Meta, StoryObj } from '@storybook/react-vite';
import { MinusIcon, PlusIcon } from 'lucide-react';
import { NumberField } from './NumberField';

const meta: Meta = { title: 'Components/NumberField' };
export default meta;

const row = { display: 'flex', alignItems: 'flex-start', gap: 'var(--ds-spacing-24)' };

const field = (id: string, props: NumberField.Root.Props) => (
  <NumberField.Root id={id} defaultValue={12} {...props}>
    <NumberField.ScrubArea>
      <label htmlFor={id}>Quantity</label>
    </NumberField.ScrubArea>
    <NumberField.Group>
      <NumberField.Decrement aria-label="Decrease">
        <MinusIcon aria-hidden />
      </NumberField.Decrement>
      <NumberField.Input />
      <NumberField.Increment aria-label="Increase">
        <PlusIcon aria-hidden />
      </NumberField.Increment>
    </NumberField.Group>
  </NumberField.Root>
);

// Figma's Default and Disabled cells; Focus is the input's `:focus-visible`.
export const Default: StoryObj = {
  render: () => (
    <div style={row}>
      {field('quantity', {})}
      {field('quantity-disabled', { disabled: true })}
    </div>
  ),
};
