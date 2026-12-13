// Hand-written. The use cases of DsTextArea (ADR 0016, rule 3).
// TextArea.props.json has no axis, so there is one use case for the default
// and one for each state that changes the look: disabled and invalid, each
// with knobs for every prop.

import 'package:ds_ui/ds_ui.dart';
import 'package:material_ui/material_ui.dart';
import 'package:widgetbook/widgetbook.dart';

final WidgetbookComponent textAreaComponent = WidgetbookComponent(
  name: 'DsTextArea',
  useCases: <WidgetbookUseCase>[
    WidgetbookUseCase(
      name: 'default',
      builder: (context) => _textArea(context),
    ),
    WidgetbookUseCase(
      name: 'disabled',
      builder: (context) => _textArea(context, disabled: true),
    ),
    WidgetbookUseCase(
      name: 'invalid',
      builder: (context) => _textArea(context, invalid: true),
    ),
  ],
);

/// A text area whose props are all knobs; the arguments set where the knobs
/// start. Unset, they start at the widget's own defaults.
Widget _textArea(
  BuildContext context, {
  bool disabled = false,
  bool invalid = false,
}) {
  const DsTextArea defaults = DsTextArea();
  final KnobsBuilder knobs = context.knobs;
  return SizedBox(
    // The widget fills the width it is given; the use case gives it some.
    width: knobs.double.slider(
      label: 'width',
      initialValue: 280,
      min: 120,
      max: 600,
    ),
    child: DsTextArea(
      hintText: knobs.string(label: 'placeholder', initialValue: 'Add a note'),
      enabled: !knobs.boolean(
        label: 'disabled',
        initialValue: disabled || !defaults.enabled,
      ),
      invalid: knobs.boolean(
        label: 'invalid',
        initialValue: invalid || defaults.invalid,
      ),
      // Behaviour, not look: empty means no limit, as the widget's default.
      maxLength: knobs.intOrNull.input(
        label: 'max length',
        initialValue: defaults.maxLength,
      ),
    ),
  );
}
