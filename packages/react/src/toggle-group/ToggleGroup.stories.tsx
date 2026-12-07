import type { Meta, StoryObj } from '@storybook/react-vite';
import { AlignCenterIcon, AlignLeftIcon, AlignRightIcon } from 'lucide-react';
import { Toggle } from '../toggle/Toggle';
import { ToggleGroup } from './ToggleGroup';

const meta: Meta = { title: 'Components/ToggleGroup' };
export default meta;

const row = { display: 'flex', alignItems: 'flex-start', gap: 'var(--ds-spacing-24)' };

const toggles = (
  <>
    <Toggle value="left" aria-label="Align left">
      <AlignLeftIcon aria-hidden />
    </Toggle>
    <Toggle value="center" aria-label="Align center">
      <AlignCenterIcon aria-hidden />
    </Toggle>
    <Toggle value="right" aria-label="Align right">
      <AlignRightIcon aria-hidden />
    </Toggle>
  </>
);

// Figma's two cells: Horizontal and Vertical.
export const Default: StoryObj = {
  render: () => (
    <div style={row}>
      <ToggleGroup aria-label="Text alignment" defaultValue={['left']}>
        {toggles}
      </ToggleGroup>
      <ToggleGroup aria-label="Text alignment" orientation="vertical" defaultValue={['left']}>
        {toggles}
      </ToggleGroup>
    </div>
  ),
};
