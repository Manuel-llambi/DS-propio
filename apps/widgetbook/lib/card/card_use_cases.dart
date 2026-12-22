// Hand-written. The use cases of DsCard (ADR 0016, rule 3): one per value of
// each axis of Card.props.json, `variant` and `tone`, and a card with composed
// content, each with knobs for every prop. With `variant: elevated` the tone
// knob changes nothing, as in React (ADR 0020, rule 12).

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
      name: 'composed content',
      builder: (context) => _card(context, composed: true),
    ),
  ],
);

/// A card whose props are all knobs; the arguments set where the knobs start.
/// Unset, they start at the widget's own defaults.
Widget _card(
  BuildContext context, {
  DsCardVariant? variant,
  DsCardTone? tone,
  bool composed = false,
}) {
  const DsCard defaults = DsCard(child: SizedBox());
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
  final String text = knobs.string(
    label: 'content',
    initialValue: composed ? 'Walk for 20 minutes' : 'Card content',
  );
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
      child: composed ? _Composed(title: text) : _Body(text),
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

/// A title, a line of muted text, a chip and a button, as an app composes a
/// card from other widgets: the card has no parts of its own (ADR 0020,
/// rule 3), so the spacing between them is the consumer's.
class _Composed extends StatelessWidget {
  const _Composed({required this.title});

  final String title;

  @override
  Widget build(BuildContext context) {
    final DsColors colors =
        Theme.of(context).extension<DsColors>() ?? DsColors.fallback;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      mainAxisSize: MainAxisSize.min,
      spacing: DsSpacing.s12,
      children: <Widget>[
        Text(
          title,
          style: TextStyle(
            color: colors.textDefault,
            fontFamily: DsFontFamily.sans,
            fontSize: DsFontSize.f18,
            fontWeight: DsFontWeight.f700,
          ),
        ),
        Text(
          'Every morning, before work.',
          style: TextStyle(
            color: colors.textMuted,
            fontFamily: DsFontFamily.sans,
            fontSize: DsFontSize.f14,
            height: DsLineHeight.l20 / DsFontSize.f14,
          ),
        ),
        DsCheckboxChip(
          value: true,
          onChanged: (_) {},
          child: const Text('Done today'),
        ),
        DsButton(
          variant: DsButtonVariant.outline,
          size: DsButtonSize.sm,
          onPressed: () {},
          child: const Text('See history'),
        ),
      ],
    );
  }
}
