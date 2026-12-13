// Hand-written. The use cases of DsInput (ADR 0016, rule 3). Input.props.json
// has no axis, so there is one use case for the default and one for each prop
// and state that changes the look: the leading icon, disabled and invalid,
// each with knobs for every prop.

import 'package:ds_ui/ds_ui.dart';
import 'package:material_ui/material_ui.dart';
import 'package:widgetbook/widgetbook.dart';

final WidgetbookComponent inputComponent = WidgetbookComponent(
  name: 'DsInput',
  useCases: <WidgetbookUseCase>[
    WidgetbookUseCase(name: 'default', builder: (context) => _input(context)),
    WidgetbookUseCase(
      name: 'leading icon',
      builder: (context) => _input(context, leadingIcon: true),
    ),
    WidgetbookUseCase(
      name: 'disabled',
      builder: (context) => _input(context, disabled: true),
    ),
    WidgetbookUseCase(
      name: 'invalid',
      builder: (context) => _input(context, invalid: true),
    ),
  ],
);

/// An input whose props are all knobs; the arguments set where the knobs
/// start. Unset, they start at the widget's own defaults.
Widget _input(
  BuildContext context, {
  bool leadingIcon = false,
  bool disabled = false,
  bool invalid = false,
}) {
  const DsInput defaults = DsInput();
  final KnobsBuilder knobs = context.knobs;
  final bool icon = knobs.boolean(
    label: 'leading icon',
    initialValue: leadingIcon,
  );
  return SizedBox(
    // The widget fills the width it is given; the use case gives it some.
    width: knobs.double.slider(
      label: 'width',
      initialValue: 280,
      min: 120,
      max: 600,
    ),
    child: DsInput(
      hintText: knobs.string(label: 'placeholder', initialValue: 'Search'),
      leadingIcon: icon ? const Icon(Icons.search) : null,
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
