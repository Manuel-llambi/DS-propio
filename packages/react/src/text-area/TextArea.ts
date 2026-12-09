// A native <textarea> wired to Base UI's Field, with our class applied (ADR 0012). Base UI has no
// multi-line component, so this is the first module that does not re-export a Base UI entry point.
// The element is Base UI's `Field.Control` rendered as a <textarea>: Field gives it its id and label,
// its name, validation and the `data-invalid`, `data-disabled`, `data-focused` and `data-filled`
// attributes, the same way it does for `Input`. No prop of our own (ADR 0012, rule 6).
//
// `Field.Control` is typed over <input>. Its runtime does not depend on the element (the only
// input-specific branch, Enter-to-commit, checks for an INPUT tag), so the props and the ref are
// adapted to <textarea> by hand below. Nothing in the types catches it if a minor version of Base UI
// starts to depend on <input>; `TextArea.test.tsx` is the check. See ../../README.md.
import {
  createElement,
  forwardRef,
  type ComponentPropsWithoutRef,
  type CSSProperties,
} from 'react';
import {
  Field,
  type FieldControlChangeEventDetails,
  type FieldControlChangeEventReason,
  type FieldControlState,
} from '@base-ui/react/field';
import { withClassName } from '../internal/withClassName';
import styles from './TextArea.module.css';

const StyledControl = withClassName(Field.Control, styles.textarea);

export type TextAreaState = FieldControlState;
export type TextAreaChangeEventReason = FieldControlChangeEventReason;
export type TextAreaChangeEventDetails = FieldControlChangeEventDetails;

export interface TextAreaProps extends Omit<
  ComponentPropsWithoutRef<'textarea'>,
  'className' | 'style'
> {
  /**
   * CSS class applied to the element, or a function that returns a class based on the component's
   * state. Placed after ours.
   */
  className?: string | ((state: TextAreaState) => string | undefined) | undefined;
  /** Style applied to the element, or a function that returns a style object based on its state. */
  style?: CSSProperties | ((state: TextAreaState) => CSSProperties | undefined) | undefined;
  /** Callback fired when the `value` changes. Use when controlled. */
  onValueChange?: ((value: string, eventDetails: TextAreaChangeEventDetails) => void) | undefined;
}

export const TextArea = forwardRef<HTMLTextAreaElement, TextAreaProps>(
  function TextArea(props, ref) {
    // The hand adaptation ADR 0012 records: the props and ref of a <textarea> passed where Base UI
    // types those of an <input>. `render` is set last, so the element is always a <textarea>.
    const controlProps = {
      ...props,
      ref,
      render: createElement('textarea'),
    } as unknown as Field.Control.Props;
    return createElement(StyledControl, controlProps);
  },
);

TextArea.displayName = 'TextArea';

// The same type namespace Base UI merges onto its components (`Input.Props`, `Input.State`, …).
export namespace TextArea {
  export type Props = TextAreaProps;
  export type State = TextAreaState;
  export type ChangeEventReason = TextAreaChangeEventReason;
  export type ChangeEventDetails = TextAreaChangeEventDetails;
}
