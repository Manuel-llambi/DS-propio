import type { Meta, StoryObj } from '@storybook/react-vite';
import {
  AlignCenterIcon,
  AlignLeftIcon,
  AlignRightIcon,
  BoldIcon,
  ItalicIcon,
  UnderlineIcon,
} from 'lucide-react';
import { Button } from '../button/Button';
import { Toggle } from '../toggle/Toggle';
import { Toolbar } from './Toolbar';

const meta: Meta = { title: 'Components/Toolbar' };
export default meta;

// Figma's one cell: the buttons are `Toggle` and `Button`, rendered through `Toolbar.Button`.
export const Default: StoryObj = {
  render: () => (
    <Toolbar.Root aria-label="Formatting">
      <Toolbar.Group aria-label="Text style">
        <Toolbar.Button render={<Toggle defaultPressed aria-label="Bold" />}>
          <BoldIcon aria-hidden />
        </Toolbar.Button>
        <Toolbar.Button render={<Toggle aria-label="Italic" />}>
          <ItalicIcon aria-hidden />
        </Toolbar.Button>
        <Toolbar.Button render={<Toggle aria-label="Underline" />}>
          <UnderlineIcon aria-hidden />
        </Toolbar.Button>
      </Toolbar.Group>
      <Toolbar.Separator />
      <Toolbar.Group aria-label="Alignment">
        <Toolbar.Button render={<Toggle defaultPressed aria-label="Align left" />}>
          <AlignLeftIcon aria-hidden />
        </Toolbar.Button>
        <Toolbar.Button render={<Toggle aria-label="Align center" />}>
          <AlignCenterIcon aria-hidden />
        </Toolbar.Button>
        <Toolbar.Button render={<Toggle aria-label="Align right" />}>
          <AlignRightIcon aria-hidden />
        </Toolbar.Button>
      </Toolbar.Group>
      <Toolbar.Separator />
      <Toolbar.Link href="#">Edited 2 min ago</Toolbar.Link>
      <Toolbar.Button render={<Button />}>Share</Toolbar.Button>
    </Toolbar.Root>
  ),
};
