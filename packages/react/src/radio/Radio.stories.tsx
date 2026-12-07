import type { Meta, StoryObj } from '@storybook/react-vite';
import { RadioGroup } from '../radio-group/RadioGroup';
import { Radio } from './Radio';

const meta: Meta = { title: 'Components/Radio' };
export default meta;

// The label is the consumer's element. Figma lays it out 8 from the radio, in 14/20 `text.default`.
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
    <RadioGroup aria-label="Options" defaultValue="one" style={column}>
      <label style={label}>
        <Radio.Root value="one">
          <Radio.Indicator />
        </Radio.Root>
        Checked
      </label>
      <label style={label}>
        <Radio.Root value="two">
          <Radio.Indicator />
        </Radio.Root>
        Unchecked
      </label>
      <label style={label}>
        <Radio.Root value="three" disabled>
          <Radio.Indicator />
        </Radio.Root>
        Disabled
      </label>
    </RadioGroup>
  ),
};
