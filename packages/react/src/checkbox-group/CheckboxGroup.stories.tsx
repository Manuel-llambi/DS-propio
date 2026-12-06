import type { Meta, StoryObj } from '@storybook/react-vite';
import { CheckIcon } from 'lucide-react';
import { Checkbox } from '../checkbox/Checkbox';
import { CheckboxGroup, type CheckboxGroupOrientation } from './CheckboxGroup';

const meta: Meta = { title: 'Components/CheckboxGroup' };
export default meta;

// The group label and each checkbox's label are the consumer's elements; Figma draws them in 14/20,
// the group label in weight 500, 12 above the checkboxes.
const text = {
  color: 'var(--ds-color-text-default)',
  fontFamily: 'var(--ds-font-family-sans)',
  fontSize: 'var(--ds-font-size-14)',
  lineHeight: 'var(--ds-line-height-20)',
};
const group = { display: 'flex', flexDirection: 'column' as const, gap: 'var(--ds-spacing-12)' };
const groupLabel = { ...text, fontWeight: 'var(--ds-font-weight-500)' };
const label = { ...text, display: 'inline-flex', alignItems: 'center', gap: 'var(--ds-spacing-8)' };

function Notifications({ orientation }: { orientation: CheckboxGroupOrientation }) {
  const id = `notifications-${orientation}`;
  return (
    <div style={group}>
      <span id={id} style={groupLabel}>
        Notifications
      </span>
      <CheckboxGroup
        aria-labelledby={id}
        orientation={orientation}
        defaultValue={['email', 'push']}
      >
        {['email', 'sms', 'push'].map((value) => (
          <label key={value} style={label}>
            <Checkbox.Root value={value}>
              <Checkbox.Indicator>
                <CheckIcon aria-hidden />
              </Checkbox.Indicator>
            </Checkbox.Root>
            {value === 'sms' ? 'SMS' : value[0]!.toUpperCase() + value.slice(1)}
          </label>
        ))}
      </CheckboxGroup>
    </div>
  );
}

export const Vertical: StoryObj = { render: () => <Notifications orientation="vertical" /> };

export const Horizontal: StoryObj = { render: () => <Notifications orientation="horizontal" /> };
