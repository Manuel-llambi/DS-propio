// Hand-written. The use cases of DsMeter (ADR 0016, rule 3): Meter.props.json
// gives it no axis and no own prop, so one use case, with knobs for every prop.

import 'package:ds_ui/ds_ui.dart';
import 'package:material_ui/material_ui.dart';
import 'package:widgetbook/widgetbook.dart';

final WidgetbookComponent meterComponent = WidgetbookComponent(
  name: 'DsMeter',
  useCases: <WidgetbookUseCase>[
    WidgetbookUseCase(name: 'default', builder: _meter),
  ],
);

/// A meter whose props are all knobs. The meter fills the width it is given,
/// so a knob sets that width.
Widget _meter(BuildContext context) {
  final KnobsBuilder knobs = context.knobs;
  final String label = knobs.string(label: 'label', initialValue: 'Storage');
  final String valueText = knobs.string(label: 'valueText', initialValue: '');
  return SizedBox(
    width: knobs.double.slider(
      label: 'width',
      initialValue: 320,
      min: 160,
      max: 640,
    ),
    child: DsMeter(
      value: knobs.double.slider(
        label: 'value',
        initialValue: 32,
        min: 0,
        max: 100,
      ),
      label: label.isEmpty ? null : Text(label),
      showValue: knobs.boolean(label: 'showValue', initialValue: true),
      valueText: valueText.isEmpty ? null : valueText,
    ),
  );
}
