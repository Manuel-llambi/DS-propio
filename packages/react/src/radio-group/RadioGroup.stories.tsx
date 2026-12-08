import type { Meta, StoryObj } from '@storybook/react-vite';
import { Radio } from '../radio/Radio';
import { RadioGroup, type RadioGroupOrientation } from './RadioGroup';

const meta: Meta = { title: 'Components/RadioGroup' };
export default meta;

// The labels are the consumer's elements. Figma draws the group label in 14/20 `text.default`,
// 12 above the radios, and each radio label 8 from its radio.
const groupLabel = {
  color: 'var(--ds-color-text-default)',
  fontFamily: 'var(--ds-font-family-sans)',
  fontSize: 'var(--ds-font-size-14)',
  lineHeight: 'var(--ds-line-height-20)',
};
const label = {
  ...groupLabel,
  display: 'inline-flex',
  alignItems: 'center',
  gap: 'var(--ds-spacing-8)',
};
const stack = { display: 'flex', flexDirection: 'column' as const, gap: 'var(--ds-spacing-12)' };
const row = { display: 'flex', alignItems: 'flex-start', gap: 'var(--ds-spacing-48)' };

const group = (orientation: RadioGroupOrientation) => (
  <div style={stack}>
    <span id={`plan-${orientation}`} style={groupLabel}>
      Plan
    </span>
    <RadioGroup
      aria-labelledby={`plan-${orientation}`}
      orientation={orientation}
      defaultValue="pro"
    >
      {['Free', 'Pro', 'Enterprise'].map((name) => (
        <label key={name} style={label}>
          <Radio.Root value={name.toLowerCase()}>
            <Radio.Indicator />
          </Radio.Root>
          {name}
        </label>
      ))}
    </RadioGroup>
  </div>
);

// Figma's two cells: Vertical and Horizontal.
export const Default: StoryObj = {
  render: () => (
    <div style={row}>
      {group('vertical')}
      {group('horizontal')}
    </div>
  ),
};
