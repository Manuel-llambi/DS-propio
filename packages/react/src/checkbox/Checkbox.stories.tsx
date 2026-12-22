import type { Meta, StoryObj } from '@storybook/react-vite';
import { CheckIcon, MinusIcon } from 'lucide-react';
import { Checkbox, type CheckboxSize } from './Checkbox';

// Keyed by the union type, so a value added to or removed from `size` fails typecheck here instead
// of leaving the control stale.
const sizes = Object.keys({ md: 0, lg: 0 } satisfies Record<CheckboxSize, 0>) as CheckboxSize[];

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

type SizeArgs = { size: CheckboxSize };

// Every check state at `lg` by default; the control switches back to `md`. `lg` changes only the
// box, the icon, the border width and the radius.
export const Large: StoryObj<SizeArgs> = {
  args: { size: 'lg' },
  argTypes: { size: { control: 'inline-radio', options: sizes } },
  render: ({ size }) => (
    <div style={column}>
      <label style={label}>
        <Checkbox.Root size={size}>
          <Checkbox.Indicator>
            <CheckIcon aria-hidden />
          </Checkbox.Indicator>
        </Checkbox.Root>
        Unchecked
      </label>
      <label style={label}>
        <Checkbox.Root size={size} defaultChecked>
          <Checkbox.Indicator>
            <CheckIcon aria-hidden />
          </Checkbox.Indicator>
        </Checkbox.Root>
        Checked
      </label>
      <label style={label}>
        <Checkbox.Root size={size} indeterminate>
          <Checkbox.Indicator>
            <MinusIcon aria-hidden />
          </Checkbox.Indicator>
        </Checkbox.Root>
        Indeterminate
      </label>
      <label style={label}>
        <Checkbox.Root size={size} disabled defaultChecked>
          <Checkbox.Indicator>
            <CheckIcon aria-hidden />
          </Checkbox.Indicator>
        </Checkbox.Root>
        Disabled
      </label>
    </div>
  ),
};
