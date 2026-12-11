// Hand-written. The use cases of DsButton (ADR 0016, rule 3): one per value of
// each axis of Button.props.json, `variant` and `size`, each with knobs for
// every prop.

import 'package:ds_ui/ds_ui.dart';
import 'package:material_ui/material_ui.dart';
import 'package:widgetbook/widgetbook.dart';

final WidgetbookComponent buttonComponent = WidgetbookComponent(
  name: 'DsButton',
  useCases: <WidgetbookUseCase>[
    for (final DsButtonVariant variant in DsButtonVariant.values)
      WidgetbookUseCase(
        name: 'variant: ${variant.name}',
        builder: (context) => _button(context, variant: variant),
      ),
    for (final DsButtonSize size in DsButtonSize.values)
      WidgetbookUseCase(
        name: 'size: ${size.name}',
        builder: (context) => _button(context, size: size),
      ),
  ],
);

/// A button whose props are all knobs; [variant] and [size] set where the
/// knobs start. Unset, they start at the widget's own defaults.
Widget _button(
  BuildContext context, {
  DsButtonVariant? variant,
  DsButtonSize? size,
}) {
  const DsButton defaults = DsButton(onPressed: null, child: SizedBox());
  final KnobsBuilder knobs = context.knobs;
  final bool disabled = knobs.boolean(label: 'disabled');
  final bool icon = knobs.boolean(label: 'leading icon');
  return DsButton(
    variant: knobs.object.dropdown<DsButtonVariant>(
      label: 'variant',
      options: DsButtonVariant.values,
      initialOption: variant ?? defaults.variant,
      labelBuilder: (value) => value.name,
    ),
    size: knobs.object.dropdown<DsButtonSize>(
      label: 'size',
      options: DsButtonSize.values,
      initialOption: size ?? defaults.size,
      labelBuilder: (value) => value.name,
    ),
    onPressed: disabled ? null : () {},
    icon: icon ? const Icon(Icons.add) : null,
    child: Text(knobs.string(label: 'label', initialValue: 'Button')),
  );
}
