// Hand-written. The use cases of DsBadge (ADR 0016, rule 3). Badge.props.json
// has no axis (ADR 0022, rule 3), so there is one use case for the default and
// one for the prop that changes the look, the icon, each with knobs for every
// prop.

import 'package:ds_ui/ds_ui.dart';
import 'package:material_ui/material_ui.dart';
import 'package:widgetbook/widgetbook.dart';

final WidgetbookComponent badgeComponent = WidgetbookComponent(
  name: 'DsBadge',
  useCases: <WidgetbookUseCase>[
    WidgetbookUseCase(name: 'default', builder: (context) => _badge(context)),
    WidgetbookUseCase(
      name: 'icon',
      builder: (context) => _badge(context, icon: true),
    ),
  ],
);

/// A badge whose props are all knobs; the arguments set where the knobs
/// start. Unset, they start at the widget's own defaults.
Widget _badge(BuildContext context, {bool icon = false}) {
  const DsBadge defaults = DsBadge(child: SizedBox());
  final KnobsBuilder knobs = context.knobs;
  final bool withIcon = knobs.boolean(
    label: 'icon',
    initialValue: icon || defaults.icon != null,
  );
  return DsBadge(
    // Decorative: the label must carry the meaning on its own (ADR 0022,
    // rule 5).
    icon: withIcon ? const Icon(Icons.home) : null,
    child: Text(knobs.string(label: 'label', initialValue: 'Floor 3')),
  );
}
