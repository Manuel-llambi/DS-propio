// The Base UI Form with our class applied and nothing else changed. See ../../README.md.
import {
  Form as BaseForm,
  type FormActions,
  type FormProps,
  type FormState,
  type FormSubmitEventDetails,
  type FormSubmitEventReason,
  type FormValidationMode,
} from '@base-ui/react/form';
import { withClassName } from '../internal/withClassName';
import styles from './Form.module.css';

export const Form = withClassName(BaseForm, styles.root);

// The type namespace Base UI merges onto its export (`Form.Props`, `Form.State`, …), restated.
export namespace Form {
  export type Props<FormValues extends Record<string, any> = Record<string, any>> =
    FormProps<FormValues>;
  export type State = FormState;
  export type Actions = FormActions;
  export type ValidationMode = FormValidationMode;
  export type SubmitEventReason = FormSubmitEventReason;
  export type SubmitEventDetails = FormSubmitEventDetails;
  export type Values<FormValues extends Record<string, any> = Record<string, any>> = FormValues;
}

export type * from '@base-ui/react/form';
