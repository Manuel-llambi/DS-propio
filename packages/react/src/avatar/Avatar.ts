// The Base UI Avatar with our classes applied to every part, and one prop of our own on Root,
// `size`. See ./Avatar.parts.ts and ../../README.md.
import type { RootProps } from './Avatar.parts';

export * as Avatar from './Avatar.parts';

export type AvatarRootProps = RootProps;
export type AvatarSize = NonNullable<RootProps['size']>;

// Base UI's other types; the local AvatarRootProps above takes precedence over Base UI's.
export type * from '@base-ui/react/avatar';
export { AvatarImageDataAttributes } from '@base-ui/react/avatar';
