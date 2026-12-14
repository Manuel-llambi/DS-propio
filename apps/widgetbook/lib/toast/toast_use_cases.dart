// Hand-written. The use cases of DsToast (ADR 0016, rule 3): one per value of
// the axis of Toast.props.json, `appearance`, and the plot-selection card of the
// app's screen, each with knobs for every prop.

import 'package:ds_ui/ds_ui.dart';
import 'package:material_ui/material_ui.dart';
import 'package:widgetbook/widgetbook.dart';

final WidgetbookComponent toastComponent = WidgetbookComponent(
  name: 'DsToast',
  useCases: <WidgetbookUseCase>[
    for (final DsToastAppearance appearance in DsToastAppearance.values)
      WidgetbookUseCase(
        name: 'appearance: ${_appearanceName(appearance)}',
        builder: (context) => _toast(context, appearance: appearance),
      ),
    WidgetbookUseCase(
      name: 'plot selection',
      builder: (context) => _toast(
        context,
        appearance: DsToastAppearance.card,
        title: 'Choose your plot',
        description: 'Pick a free spot on the map to build your next habit.',
        actions: true,
      ),
    ),
  ],
);

/// The React name of an appearance: `defaultAppearance` is React's `default`.
String _appearanceName(DsToastAppearance appearance) =>
    appearance == DsToastAppearance.defaultAppearance
    ? 'default'
    : appearance.name;

/// A toast whose props are all knobs; the arguments set where the knobs
/// start. Unset, they start at the widget's own defaults.
Widget _toast(
  BuildContext context, {
  DsToastAppearance? appearance,
  String title = 'Saved',
  String description = 'Your changes are saved.',
  bool actions = false,
}) {
  const DsToast defaults = DsToast(title: '');
  final KnobsBuilder knobs = context.knobs;
  final DsToastAppearance chosen = knobs.object.dropdown<DsToastAppearance>(
    label: 'appearance',
    options: DsToastAppearance.values,
    initialOption: appearance ?? defaults.appearance,
    labelBuilder: _appearanceName,
  );
  final bool card = chosen == DsToastAppearance.card;
  final bool withActions = knobs.boolean(
    label: 'actions',
    initialValue: actions,
  );
  final bool withIcon = knobs.boolean(label: 'icon', initialValue: true);
  final String text = knobs.string(
    label: 'description',
    initialValue: description,
  );
  return SizedBox(
    // The toast fills the width it is given; the use case gives it some.
    width: knobs.double.slider(
      label: 'width',
      initialValue: 380,
      min: 240,
      max: 600,
    ),
    child: DsToast(
      appearance: chosen,
      type: knobs.object.dropdown<DsToastType>(
        label: 'type',
        options: DsToastType.values,
        initialOption: defaults.type,
        labelBuilder: (value) => value.name,
      ),
      icon: withIcon ? const Icon(Icons.info_outline) : null,
      title: knobs.string(label: 'title', initialValue: title),
      // Empty means no description.
      description: text.isEmpty ? null : text,
      // The card takes a row of buttons; the default toast, one action.
      actions: !withActions
          ? const <Widget>[]
          : card
          ? <Widget>[
              DsButton(
                variant: DsButtonVariant.outline,
                onPressed: () {},
                child: const Text('Later'),
              ),
              DsButton(onPressed: () {}, child: const Text('Choose')),
            ]
          : <Widget>[
              DsButton(
                variant: DsButtonVariant.outline,
                size: DsButtonSize.sm,
                onPressed: () {},
                child: const Text('Undo'),
              ),
            ],
    ),
  );
}
