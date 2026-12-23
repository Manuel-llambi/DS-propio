// Hand-written. The use cases of DsCheckbox (ADR 0016, rule 3): one per value
// of the one axis of Checkbox.props.json, `size`, and one for each state that
// changes the look, `checked`, `indeterminate` and `disabled`, each with knobs
// for every prop. The checkbox keeps the value a tap gives it, as an app does,
// until a knob changes it.

import 'package:ds_ui/ds_ui.dart';
import 'package:material_ui/material_ui.dart';
import 'package:widgetbook/widgetbook.dart';

final WidgetbookComponent checkboxComponent = WidgetbookComponent(
  name: 'DsCheckbox',
  useCases: <WidgetbookUseCase>[
    for (final DsCheckboxSize size in DsCheckboxSize.values)
      WidgetbookUseCase(
        name: 'size: ${size.name}',
        builder: (context) => _checkbox(context, size: size),
      ),
    WidgetbookUseCase(
      name: 'checked',
      builder: (context) => _checkbox(context, checked: true),
    ),
    WidgetbookUseCase(
      name: 'indeterminate',
      builder: (context) => _checkbox(context, indeterminate: true),
    ),
    WidgetbookUseCase(
      name: 'disabled',
      builder: (context) => _checkbox(context, disabled: true),
    ),
  ],
);

/// A checkbox whose props are all knobs; the arguments set where the knobs
/// start. Unset, [size] starts at the widget's own default.
Widget _checkbox(
  BuildContext context, {
  DsCheckboxSize? size,
  bool checked = false,
  bool indeterminate = false,
  bool disabled = false,
}) {
  const DsCheckbox defaults = DsCheckbox(value: false, onChanged: null);
  final KnobsBuilder knobs = context.knobs;
  final bool value = knobs.boolean(label: 'checked', initialValue: checked);
  final bool mixed = knobs.boolean(
    label: 'indeterminate',
    initialValue: indeterminate,
  );
  return _Toggle(
    // A new value from a knob replaces the one a tap gave.
    key: ValueKey<(bool, bool)>((value, mixed)),
    value: value,
    indeterminate: mixed,
    disabled: knobs.boolean(label: 'disabled', initialValue: disabled),
    size: knobs.object.dropdown<DsCheckboxSize>(
      label: 'size',
      options: DsCheckboxSize.values,
      initialOption: size ?? defaults.size,
      labelBuilder: (value) => value.name,
    ),
  );
}

class _Toggle extends StatefulWidget {
  const _Toggle({
    super.key,
    required this.value,
    required this.indeterminate,
    required this.disabled,
    required this.size,
  });

  final bool value;
  final bool indeterminate;
  final bool disabled;
  final DsCheckboxSize size;

  @override
  State<_Toggle> createState() => _ToggleState();
}

class _ToggleState extends State<_Toggle> {
  late bool _value = widget.value;
  late bool _indeterminate = widget.indeterminate;

  @override
  Widget build(BuildContext context) {
    return DsCheckbox(
      value: _value,
      indeterminate: _indeterminate,
      size: widget.size,
      // The app decides when indeterminate ends, as with Base UI; here a tap
      // ends it.
      onChanged: widget.disabled
          ? null
          : (v) => setState(() {
              _value = v;
              _indeterminate = false;
            }),
    );
  }
}
