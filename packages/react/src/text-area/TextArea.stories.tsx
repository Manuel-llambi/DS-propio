import type { Meta, StoryObj } from '@storybook/react-vite';
import { Field } from '../field/Field';
import { TextArea } from './TextArea';

const meta = {
  title: 'Components/TextArea',
  component: TextArea,
  args: { 'aria-label': 'Example text area', placeholder: 'Placeholder', rows: 3 },
  // The box fills its container (ADR 0012, rule 9); this frame is the example's width only.
  decorators: [(Story) => <div style={{ width: '15rem' }}>{Story()}</div>],
} satisfies Meta<typeof TextArea>;
export default meta;

type Story = StoryObj<typeof meta>;

// Hover and focus are interaction states: hover it, or click or tab into it.
export const Default: Story = {};

export const Filled: Story = {
  args: { defaultValue: 'Walk for twenty minutes after lunch, every weekday.' },
};

// Text taller than the box scrolls inside it; the box does not grow (ADR 0012, rule 8).
export const Overflowing: Story = {
  args: {
    defaultValue:
      'Walk for twenty minutes after lunch, every weekday. Take the long way round the park, ' +
      'and leave the phone in the pocket. On rainy days, walk the stairs of the building instead. ' +
      'Write down how it felt in the evening.',
  },
};

// Base UI sets `data-invalid` only inside a Field.
export const Invalid: Story = {
  render: (args) => (
    <Field.Root invalid>
      <TextArea {...args} />
    </Field.Root>
  ),
  args: { defaultValue: 'Walk for twenty minutes after lunch.' },
};

export const Disabled: Story = { args: { disabled: true } };

// Inside a Field, with its label and description, as a form uses it.
export const InField: Story = {
  render: (args) => (
    <Field.Root>
      <Field.Label>Notes</Field.Label>
      <TextArea {...args} />
      <Field.Description>Anything that helps you keep the habit.</Field.Description>
    </Field.Root>
  ),
  args: { 'aria-label': undefined },
};
