import type { CSSProperties } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { CheckIcon } from 'lucide-react';
import { Button } from '../button/Button';
import { Checkbox } from '../checkbox/Checkbox';
import { Field } from '../field/Field';
import { Fieldset } from '../fieldset/Fieldset';
import { Input } from '../input/Input';
import { Form } from './Form';

const meta: Meta = { title: 'Components/Form' };
export default meta;

// Figma draws the form inside a surface to show where it sits; Form draws nothing of its own, so the
// surface, the checkbox label and the action row are laid out here with tokens.
const surface: CSSProperties = {
  width: 600,
  padding: 'var(--ds-spacing-32)',
  border: 'var(--ds-border-width-1) solid var(--ds-color-border-default)',
  borderRadius: 'var(--ds-radius-12)',
  background: 'var(--ds-color-surface-default)',
  fontFamily: 'var(--ds-font-family-sans)',
};
const row: CSSProperties = { display: 'flex', gap: 'var(--ds-spacing-16)' };
const grow: CSSProperties = { flex: 1 };
const checkboxLabel: CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: 'var(--ds-spacing-8)',
  color: 'var(--ds-color-text-default)',
  fontSize: 'var(--ds-font-size-14)',
  lineHeight: 'var(--ds-line-height-20)',
};
const actions: CSSProperties = {
  display: 'flex',
  justifyContent: 'flex-end',
  gap: 'var(--ds-spacing-12)',
};

export const Default: StoryObj = {
  render: () => (
    <div style={surface}>
      <Form onSubmit={(event) => event.preventDefault()}>
        <Fieldset.Root>
          <Fieldset.Legend>Shipping address</Fieldset.Legend>
          <div style={row}>
            <Field.Root name="firstName" style={grow}>
              <Field.Label>First name</Field.Label>
              <Input required />
            </Field.Root>
            <Field.Root name="lastName" style={grow}>
              <Field.Label>Last name</Field.Label>
              <Input required />
            </Field.Root>
          </div>
          <Field.Root name="street">
            <Field.Label>Street address</Field.Label>
            <Input required />
          </Field.Root>
        </Fieldset.Root>
        <label style={checkboxLabel}>
          <Checkbox.Root name="saveAddress" defaultChecked>
            <Checkbox.Indicator>
              <CheckIcon aria-hidden />
            </Checkbox.Indicator>
          </Checkbox.Root>
          Save this address
        </label>
        <div style={actions}>
          <Button type="reset" variant="outline">
            Cancel
          </Button>
          <Button type="submit">Save address</Button>
        </div>
      </Form>
    </div>
  ),
};
