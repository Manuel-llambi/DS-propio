import { forwardRef, type ComponentType } from 'react';

// Base UI accepts `className` on every part either as a string or as a function of the part's
// state. Both forms are kept; ours is placed first, so a consumer's class follows it.
type ConsumerClassName = string | ((state: unknown) => string | undefined) | undefined;

function join(ours: string | undefined, theirs: string | undefined): string | undefined {
  if (!ours) return theirs;
  if (!theirs) return ours;
  return `${ours} ${theirs}`;
}

function nameOf(component: ComponentType<never>): string | undefined {
  const { displayName, name } = component as { displayName?: string; name?: string };
  return displayName || name || undefined;
}

/**
 * Give a Base UI part our class and change nothing else about it: same props type, same ref, same
 * data attributes, same display name. See ../../README.md → "How a module is styled".
 */
export function withClassName<C extends ComponentType<never>>(
  Component: C,
  className: string | undefined,
): C {
  const Inner = Component as unknown as ComponentType<Record<string, unknown>>;

  const Styled = forwardRef<unknown, Record<string, unknown>>(function Styled(props, ref) {
    const { className: theirs, ...rest } = props as { className?: ConsumerClassName };
    const merged =
      typeof theirs === 'function'
        ? (state: unknown) => join(className, theirs(state))
        : join(className, theirs);
    return <Inner {...rest} ref={ref} className={merged} />;
  });

  const displayName = nameOf(Component);
  if (displayName) Styled.displayName = displayName;

  return Styled as unknown as C;
}
