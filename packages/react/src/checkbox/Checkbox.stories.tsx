import type { Meta, StoryObj } from '@storybook/react-vite';
import { CheckIcon, MinusIcon } from 'lucide-react';
import { Checkbox } from './Checkbox';

const meta: Meta = { title: 'Components/Checkbox' };
export default meta;

// The label is the consumer's element. Figma lays it out 8 from the box, in 14/20 `text.default`.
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

export const Default: StoryObj = {
  render: () => (
    <div style={column}>
      <label style={label}>
        <Checkbox.Root>
          <Checkbox.Indicator>
            <CheckIcon aria-hidden />
          </Checkbox.Indicator>
        </Checkbox.Root>
        Unchecked
      </label>
      <label style={label}>
        <Checkbox.Root defaultChecked>
          <Checkbox.Indicator>
            <CheckIcon aria-hidden />
          </Checkbox.Indicator>
        </Checkbox.Root>
        Checked
      </label>
      <label style={label}>
        <Checkbox.Root indeterminate>
          <Checkbox.Indicator>
            <MinusIcon aria-hidden />
          </Checkbox.Indicator>
        </Checkbox.Root>
        Indeterminate
      </label>
    </div>
  ),
};

export const Disabled: StoryObj = {
  render: () => (
    <div style={column}>
      <label style={label}>
        <Checkbox.Root disabled>
          <Checkbox.Indicator>
            <CheckIcon aria-hidden />
          </Checkbox.Indicator>
        </Checkbox.Root>
        Unchecked
      </label>
      <label style={label}>
        <Checkbox.Root disabled defaultChecked>
          <Checkbox.Indicator>
            <CheckIcon aria-hidden />
          </Checkbox.Indicator>
        </Checkbox.Root>
        Checked
      </label>
    </div>
  ),
};
