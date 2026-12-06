// Every Meter part, each a Base UI part with our class applied. Root also takes one prop of our own,
// `level`, rendered as `data-ds-level` (the ADR 0011 pattern). Each part restates the type namespace
// Base UI merges onto it. See ../../README.md → "How a module is styled".
import { createElement, forwardRef } from 'react';
import { Meter as Base } from '@base-ui/react/meter';
import { withClassName } from '../internal/withClassName';
import styles from './Meter.module.css';

const StyledRoot = withClassName(Base.Root, styles.root);

export interface RootProps extends Base.Root.Props {
  /**
   * How the measurement reads: the colour of the indicator. The values are the Figma `Level` axis,
   * lower-cased. Set it from the value; the colour reinforces the number and never replaces it.
   * @default 'low'
   */
  level?: 'low' | 'medium' | 'high' | undefined;
}

export const Root = forwardRef<HTMLDivElement, Omit<RootProps, 'ref'>>(function MeterRoot(
  { level = 'low', ...rest },
  ref,
) {
  // Always set, the default included, so the stylesheet never has to guess which value is implied.
  // Placed after `rest`, so the attribute always agrees with the prop.
  const attributes = { 'data-ds-level': level };
  return createElement(StyledRoot, { ...rest, ref, ...attributes });
});

Root.displayName = 'MeterRoot';

export namespace Root {
  export type State = Base.Root.State;
  export type Props = RootProps;
}

export const Label = withClassName(Base.Label, styles.label);
export namespace Label {
  export type State = Base.Label.State;
  export type Props = Base.Label.Props;
}

export const Value = withClassName(Base.Value, styles.value);
export namespace Value {
  export type State = Base.Value.State;
  export type Props = Base.Value.Props;
}

export const Track = withClassName(Base.Track, styles.track);
export namespace Track {
  export type State = Base.Track.State;
  export type Props = Base.Track.Props;
}

export const Indicator = withClassName(Base.Indicator, styles.indicator);
export namespace Indicator {
  export type State = Base.Indicator.State;
  export type Props = Base.Indicator.Props;
}
