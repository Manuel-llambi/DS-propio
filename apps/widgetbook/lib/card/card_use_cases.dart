// Hand-written. The use cases of DsCard (ADR 0016, rule 3): one per value of
// each axis of Card.props.json, `variant` and `tone`, and a card with every
// part (ADR 0020, rule 18), each with knobs for every prop. With
// `variant: elevated` the tone knob changes nothing, as in React (ADR 0020,
// rule 12).

import 'package:ds_tokens/ds_tokens.dart';
import 'package:ds_ui/ds_ui.dart';
import 'package:material_ui/material_ui.dart';
import 'package:widgetbook/widgetbook.dart';

final WidgetbookComponent cardComponent = WidgetbookComponent(
  name: 'DsCard',
  useCases: <WidgetbookUseCase>[
    for (final DsCardVariant variant in DsCardVariant.values)
      WidgetbookUseCase(
        name: 'variant: ${variant.name}',
        builder: (context) => _card(context, variant: variant),
      ),
    for (final DsCardTone tone in DsCardTone.values)
      WidgetbookUseCase(
        name: 'tone: ${tone.name}',
        builder: (context) => _card(context, tone: tone),
      ),
    WidgetbookUseCase(
      name: 'parts',
      builder: (context) => _card(context, parts: true),
    ),
  ],
);

/// A card whose props are all knobs; the arguments set where the knobs start.
/// Unset, they start at the widget's own defaults. The parts start shown when
/// [parts] is true; an empty text knob or an unchecked part knob is none.
Widget _card(
  BuildContext context, {
  DsCardVariant? variant,
  DsCardTone? tone,
  bool parts = false,
}) {
  const DsCard defaults = DsCard();
  final KnobsBuilder knobs = context.knobs;
  final DsCardVariant chosenVariant = knobs.object.dropdown<DsCardVariant>(
    label: 'variant',
    options: DsCardVariant.values,
    initialOption: variant ?? defaults.variant,
    labelBuilder: (value) => value.name,
  );
  final DsCardTone chosenTone = knobs.object.dropdown<DsCardTone>(
    label: 'tone',
    options: DsCardTone.values,
    initialOption: tone ?? defaults.tone,
    labelBuilder: (value) => value.name,
  );
  final bool leading = knobs.boolean(label: 'leading', initialValue: parts);
  final String title = knobs.string(
    label: 'title',
    initialValue: parts ? 'Morning walk' : '',
  );
  final String description = knobs.string(
    label: 'description',
    initialValue: parts ? 'Every morning, before work.' : '',
  );
  final bool trailing = knobs.boolean(label: 'trailing', initialValue: parts);
  final String text = knobs.string(
    label: 'content',
    initialValue: parts ? 'Day 6 of 10' : 'Card content',
  );
  final bool footer = knobs.boolean(label: 'footer', initialValue: parts);
  return SizedBox(
    // The card is as wide as its content; the use case gives it a width.
    width: knobs.double.slider(
      label: 'width',
      initialValue: 320,
      min: 200,
      max: 560,
    ),
    child: DsCard(
      variant: chosenVariant,
      tone: chosenTone,
      // A chip before the texts, as the habit card puts a checkbox there.
      leading: leading
          ? DsCheckboxChip(
              value: true,
              onChanged: (_) {},
              child: const Text('Done'),
            )
          : null,
      title: title.isEmpty ? null : Text(title),
      description: description.isEmpty ? null : Text(description),
      trailing: trailing ? const _Body('Floor 3') : null,
      footer: footer
          ? DsButton(
              variant: DsButtonVariant.ghost,
              size: DsButtonSize.sm,
              onPressed: () {},
              child: const Text('See history'),
            )
          : null,
      child: text.isEmpty ? null : _Body(text),
    ),
  );
}

/// One line of body text.
class _Body extends StatelessWidget {
  const _Body(this.text);

  final String text;

  @override
  Widget build(BuildContext context) {
    final DsColors colors =
        Theme.of(context).extension<DsColors>() ?? DsColors.fallback;
    return Text(
      text,
      style: TextStyle(
        color: colors.textDefault,
        fontFamily: DsFontFamily.sans,
        fontSize: DsFontSize.f16,
        height: DsLineHeight.l24 / DsFontSize.f16,
      ),
    );
  }
}
