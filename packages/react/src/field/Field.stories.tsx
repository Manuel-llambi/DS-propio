import type { Meta, StoryObj } from '@storybook/react-vite';
import { CircleXIcon } from 'lucide-react';
import { Input } from '../input/Input';
import { Field } from './Field';

const meta: Meta = { title: 'Components/Field' };
export default meta;

function EmailField({
  invalid = false,
  disabled = false,
}: {
  invalid?: boolean;
  disabled?: boolean;
}) {
  return (
    <Field.Root invalid={invalid} disabled={disabled} style={{ width: 280 }}>
      <Field.Label>Email</Field.Label>
      <Input
        type="email"
        placeholder="Placeholder"
        defaultValue={invalid ? 'jane@example.com' : undefined}
      />
      <Field.Description>We only use it for receipts.</Field.Description>
      <Field.Error match={invalid || undefined}>
        <CircleXIcon aria-hidden />
        Enter a valid email address.
      </Field.Error>
    </Field.Root>
  );
}

export const Default: StoryObj = { render: () => <EmailField /> };

export const Invalid: StoryObj = { render: () => <EmailField invalid /> };

export const Disabled: StoryObj = { render: () => <EmailField disabled /> };
