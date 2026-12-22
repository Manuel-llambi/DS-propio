// Hand-written. The use cases of DsDrawer (ADR 0016, rule 3): Drawer.Popup has
// no axis of its own, so one per value of `side`, which stands for Base UI's
// `data-swipe-direction`, each with knobs for every prop. Only the surface is
// shown, against the edge of its side: the app presents it with Material.

import 'package:ds_tokens/ds_tokens.dart';
import 'package:ds_ui/ds_ui.dart';
import 'package:material_ui/material_ui.dart';
import 'package:widgetbook/widgetbook.dart';

final WidgetbookComponent drawerComponent = WidgetbookComponent(
  name: 'DsDrawer',
  useCases: <WidgetbookUseCase>[
    WidgetbookUseCase(
      name: 'side: right',
      builder: (context) => _drawer(
        context,
        side: DsDrawerSide.right,
        title: 'Edit details',
        description: 'Changes save when you close.',
      ),
    ),
    WidgetbookUseCase(
      name: 'side: bottom',
      builder: (context) => _drawer(
        context,
        side: DsDrawerSide.bottom,
        title: 'Share file',
        description: 'Anyone with the link can view.',
      ),
    ),
  ],
);

/// A drawer whose props are all knobs; the arguments set where the knobs
/// start. Unset, the side starts at the widget's own default.
Widget _drawer(
  BuildContext context, {
  DsDrawerSide? side,
  required String title,
  required String description,
}) {
  const DsDrawer defaults = DsDrawer();
  final KnobsBuilder knobs = context.knobs;
  final DsDrawerSide chosen = knobs.object.dropdown<DsDrawerSide>(
    label: 'side',
    options: DsDrawerSide.values,
    initialOption: side ?? defaults.side,
    labelBuilder: (value) => value.name,
  );
  final String titleText = knobs.string(label: 'title', initialValue: title);
  final String descriptionText = knobs.string(
    label: 'description',
    initialValue: description,
  );
  final bool withContent = knobs.boolean(label: 'content', initialValue: true);
  final bool right = chosen == DsDrawerSide.right;
  return Align(
    // Against the edge of its side, as the web's viewport places it.
    alignment: right ? Alignment.centerRight : Alignment.bottomCenter,
    child: DsDrawer(
      side: chosen,
      // Empty means none.
      title: titleText.isEmpty ? null : Text(titleText),
      description: descriptionText.isEmpty ? null : Text(descriptionText),
      child: withContent
          // Laid out as React's Drawer.Content: a column, `spacing.16` apart.
          ? Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              mainAxisSize: MainAxisSize.min,
              spacing: DsSpacing.s16,
              children: <Widget>[
                const DsInput(hintText: 'Name'),
                DsButton(onPressed: () {}, child: const Text('Save')),
              ],
            )
          : null,
    ),
  );
}
