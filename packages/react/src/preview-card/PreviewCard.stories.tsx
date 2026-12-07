import type { CSSProperties } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Avatar } from '../avatar/Avatar';
import { PreviewCard } from './PreviewCard';

const meta: Meta = { title: 'Components/PreviewCard' };
export default meta;

// The identity row, the bio and the stats are drawn in Figma but are not Base UI parts, so this
// story lays them out with tokens. Figma fixes the card at 320 wide, a width with no token, so the
// card here takes the width of its content.
const identity: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 'var(--ds-spacing-12)',
};
const names: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
};
const name: CSSProperties = { fontWeight: 'var(--ds-font-weight-600)' };
const handle: CSSProperties = {
  color: 'var(--ds-color-text-muted)',
  fontSize: 'var(--ds-font-size-12)',
  lineHeight: 'var(--ds-line-height-16)',
};
const bio: CSSProperties = { margin: 0 };
const stats: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 'var(--ds-spacing-16)',
};
const stat: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 'var(--ds-spacing-4)',
};
const statValue: CSSProperties = { fontWeight: 'var(--ds-font-weight-600)' };
const statLabel: CSSProperties = { color: 'var(--ds-color-text-muted)' };

export const Default: StoryObj = {
  render: () => (
    <PreviewCard.Root>
      <p>
        Hover <PreviewCard.Trigger href="#">@jane</PreviewCard.Trigger> to preview the profile.
      </p>
      <PreviewCard.Portal>
        <PreviewCard.Positioner sideOffset={8}>
          <PreviewCard.Popup>
            <div style={identity}>
              <Avatar.Root size="48">
                <Avatar.Fallback>JD</Avatar.Fallback>
              </Avatar.Root>
              <div style={names}>
                <span style={name}>Jane Doe</span>
                <span style={handle}>@jane</span>
              </div>
            </div>
            <p style={bio}>
              Design systems at Atlas. Writes about tokens, type and the systems behind them.
            </p>
            <div style={stats}>
              <span style={stat}>
                <span style={statValue}>214</span>
                <span style={statLabel}>following</span>
              </span>
              <span style={stat}>
                <span style={statValue}>1.2k</span>
                <span style={statLabel}>followers</span>
              </span>
            </div>
          </PreviewCard.Popup>
        </PreviewCard.Positioner>
      </PreviewCard.Portal>
    </PreviewCard.Root>
  ),
};
