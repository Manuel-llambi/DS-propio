// Hand-written. The use cases of DsCard: the same three variants as the Figma
// component set (`.figma/maps/components.json` → Card) and the stories of
// @ds/react, every part shown. They cover each value of each axis of
// Card.props.json, `variant` and `tone` (ADR 0016, rule 3), each with knobs
// for every prop. Tone is ignored with `variant: elevated`, so there is no
// elevated/success use case (ADR 0020, rule 12). The leading checkbox, the
// trailing badge, the content and the footer button mirror the Figma
// instance-swap defaults; they are examples, not part of the widget's API.

import 'package:ds_tokens/ds_tokens.dart';
import 'package:ds_ui/ds_ui.dart';
import 'package:material_ui/material_ui.dart';
import 'package:widgetbook/widgetbook.dart';

final WidgetbookComponent cardComponent = WidgetbookComponent(
  name: 'DsCard',
  useCases: <WidgetbookUseCase>[
    WidgetbookUseCase(
      name: 'outlined',
      builder: (context) => _card(
        context,
        variant: DsCardVariant.outlined,
        tone: DsCardTone.neutral,
      ),
    ),
    WidgetbookUseCase(
      name: 'outlined success',
      builder: (context) => _card(
        context,
        variant: DsCardVariant.outlined,
        tone: DsCardTone.success,
      ),
    ),
    WidgetbookUseCase(
      name: 'elevated',
      builder: (context) => _card(context, variant: DsCardVariant.elevated),
    ),
  ],
);

/// A card whose props are all knobs; the arguments set where the knobs start.
/// Unset, they start at the widget's own defaults. Every part starts shown; an
/// empty text knob or an unchecked part knob is none.
Widget _card(BuildContext context, {DsCardVariant? variant, DsCardTone? tone}) {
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
  final bool leading = knobs.boolean(label: 'leading', initialValue: true);
  final String title = knobs.string(label: 'title', initialValue: 'Card title');
  final String description = knobs.string(
    label: 'description',
    initialValue: 'Card description',
  );
  final bool trailing = knobs.boolean(label: 'trailing', initialValue: true);
  final String text = knobs.string(
    label: 'content',
    initialValue: 'Consumer content',
  );
  final bool footer = knobs.boolean(label: 'footer', initialValue: true);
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
      leading: leading
          ? DsCheckbox(value: false, onChanged: (_) {}, size: DsCheckboxSize.lg)
          : null,
      title: title.isEmpty ? null : Text(title),
      description: description.isEmpty ? null : Text(description),
      trailing: trailing ? const DsBadge(child: Text('Badge')) : null,
      footer: footer
          ? DsButton(
              variant: DsButtonVariant.ghost,
              size: DsButtonSize.sm,
              onPressed: () {},
              child: const Text('Action'),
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
