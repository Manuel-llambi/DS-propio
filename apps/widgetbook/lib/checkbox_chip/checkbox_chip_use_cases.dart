// Hand-written. The use cases of DsCheckboxChip (ADR 0016, rule 3).
// CheckboxChip.props.json has no axis and no own prop, so there is one use
// case for each state that changes the look: unchecked, checked and disabled,
// each with knobs for every prop. The chip keeps the value a tap gives it, as
// an app does, until a knob changes it.

import 'package:ds_ui/ds_ui.dart';
import 'package:material_ui/material_ui.dart';
import 'package:widgetbook/widgetbook.dart';

final WidgetbookComponent checkboxChipComponent = WidgetbookComponent(
  name: 'DsCheckboxChip',
  useCases: <WidgetbookUseCase>[
    WidgetbookUseCase(
      name: 'unchecked',
      builder: (context) => _checkboxChip(context),
    ),
    WidgetbookUseCase(
      name: 'checked',
      builder: (context) => _checkboxChip(context, checked: true),
    ),
    WidgetbookUseCase(
      name: 'disabled',
      builder: (context) => _checkboxChip(context, disabled: true),
    ),
  ],
);

/// A chip whose props are all knobs; the arguments set where the knobs start.
Widget _checkboxChip(
  BuildContext context, {
  bool checked = false,
  bool disabled = false,
}) {
  final KnobsBuilder knobs = context.knobs;
  final bool value = knobs.boolean(label: 'checked', initialValue: checked);
  return _Toggle(
    // A new value from the knob replaces the one a tap gave.
    key: ValueKey<bool>(value),
    value: value,
    disabled: knobs.boolean(label: 'disabled', initialValue: disabled),
    label: knobs.string(label: 'label', initialValue: 'Pending'),
  );
}

class _Toggle extends StatefulWidget {
  const _Toggle({
    super.key,
    required this.value,
    required this.disabled,
    required this.label,
  });

  final bool value;
  final bool disabled;
  final String label;

  @override
  State<_Toggle> createState() => _ToggleState();
}

class _ToggleState extends State<_Toggle> {
  late bool _value = widget.value;

  @override
  Widget build(BuildContext context) {
    return DsCheckboxChip(
      value: _value,
      onChanged: widget.disabled ? null : (v) => setState(() => _value = v),
      child: Text(widget.label),
    );
  }
}
