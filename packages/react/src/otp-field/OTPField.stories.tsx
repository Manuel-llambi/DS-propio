import type { Meta, StoryObj } from '@storybook/react-vite';
import { Fragment } from 'react';
import { OTPField } from './OTPField';

const LENGTH = 6;

const meta: Meta = { title: 'Components/OTPField' };
export default meta;

const column = { display: 'flex', flexDirection: 'column' as const, gap: 'var(--ds-spacing-16)' };

const field = (props: Partial<OTPField.Root.Props>) => (
  <OTPField.Root length={LENGTH} aria-label="Verification code" {...props}>
    {Array.from({ length: LENGTH }, (_, index) => (
      <Fragment key={index}>
        {index === LENGTH / 2 && <OTPField.Separator />}
        <OTPField.Input aria-label={`Character ${index + 1} of ${LENGTH}`} />
      </Fragment>
    ))}
  </OTPField.Root>
);

// Figma's Empty, Partial and Complete cells. Invalid needs `Field.Root`, as on Input.
export const Default: StoryObj = {
  render: () => (
    <div style={column}>
      {field({})}
      {field({ defaultValue: '481' })}
      {field({ defaultValue: '481903' })}
    </div>
  ),
};
