// The Base UI Meter with our classes applied to every part. See ./Meter.parts.ts and
// ../../README.md.
import type { RootProps } from './Meter.parts';

export * as Meter from './Meter.parts';

export type MeterRootProps = RootProps;
export type MeterLevel = NonNullable<RootProps['level']>;

// Base UI's other types; the local MeterRootProps above takes precedence over Base UI's.

export type * from '@base-ui/react/meter';
