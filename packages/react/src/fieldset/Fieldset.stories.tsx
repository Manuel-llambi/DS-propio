import type { CSSProperties } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Field } from '../field/Field';
import { Input } from '../input/Input';
import { Fieldset } from './Fieldset';

const meta: Meta = { title: 'Components/Fieldset' };
export default meta;

// The legend's help text and the row of fields are drawn in Figma but are not Base UI parts, so this
// story lays them out with tokens.
const help: CSSProperties = {
  color: 'var(--ds-color-text-muted)',
  fontSize: 'var(--ds-font-size-14)',
  fontWeight: 'var(--ds-font-weight-400)',
  lineHeight: 'var(--ds-line-height-20)',
};
const row: CSSProperties = { display: 'flex', gap: 'var(--ds-spacing-16)' };
const grow: CSSProperties = { flex: 1 };

export const Default: StoryObj = {
  render: () => (
    <Fieldset.Root style={{ width: 600 }}>
      <Fieldset.Legend>
        Shipping address
        <span style={help}>Where we send the order.</span>
      </Fieldset.Legend>
      <div style={row}>
        <Field.Root style={grow}>
          <Field.Label>First name</Field.Label>
          <Input />
        </Field.Root>
        <Field.Root style={grow}>
          <Field.Label>Last name</Field.Label>
          <Input />
        </Field.Root>
      </div>
      <Field.Root>
        <Field.Label>Street address</Field.Label>
        <Input />
      </Field.Root>
    </Fieldset.Root>
  ),
};
