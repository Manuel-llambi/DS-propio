import type { Meta, StoryObj } from '@storybook/react-vite';
import { Slider } from './Slider';

const meta: Meta = { title: 'Components/Slider' };
export default meta;

// Figma draws the slider 240 wide; the width is unbound, so the story sets it.
const column = {
  display: 'flex',
  flexDirection: 'column' as const,
  gap: 'var(--ds-spacing-32)',
  width: 240,
};

const slider = (defaultValue: number | number[], disabled = false) => (
  <Slider.Root defaultValue={defaultValue} disabled={disabled}>
    <Slider.Label>Volume</Slider.Label>
    <Slider.Value />
    <Slider.Control>
      <Slider.Track>
        <Slider.Indicator />
        {(Array.isArray(defaultValue) ? defaultValue : [defaultValue]).map((_, index) => (
          <Slider.Thumb key={index} index={index} />
        ))}
      </Slider.Track>
    </Slider.Control>
  </Slider.Root>
);

// Figma's Single and Range cells, each enabled and disabled.
export const Default: StoryObj = {
  render: () => (
    <div style={column}>
      {slider(60)}
      {slider([25, 60])}
      {slider(60, true)}
      {slider([25, 60], true)}
    </div>
  ),
};
