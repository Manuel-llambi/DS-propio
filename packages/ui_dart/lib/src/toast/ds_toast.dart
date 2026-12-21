// Hand-written. Mirrors `Toast.Root` of the React library (packages/react/src/toast): the same own
// prop, `appearance` (ADR 0015, rule 2), and Base UI's `data-type` as `type`, with every value from
// the cells of Toast.style.json, read as tokens (rule 4). Tests generated from Toast.style.json
// check each cell: test/toast/, and the manifest beside this file says which cells are implemented.
//
// Only the toast itself: no viewport, no manager, no timeout and no swipe. The app decides where
// a toast is placed and when it goes away.

import 'package:ds_tokens/ds_tokens.dart';
import 'package:material_ui/material_ui.dart';

import '../ds_text_style_scope.dart';

/// The look of the toast: Toast.props.json, `Toast.Root` `appearance`.
///
/// React's `'default'` is a reserved word in Dart, so it takes the axis name
/// as a suffix: [defaultAppearance]. Every other value keeps its React name.
enum DsToastAppearance { defaultAppearance, card }

/// What the toast reports: Base UI's `data-type` on `Toast.Root`. No type on
/// the web is [neutral] here. It changes only the colour of the icon.
enum DsToastType { neutral, success, warning, danger }

/// A toast styled from the design tokens.
///
/// A row: the leading [icon], then the [title] and [description]. In
/// [DsToastAppearance.defaultAppearance] the action sits below the
/// description; in [DsToastAppearance.card] the [actions] fill a second row in
/// equal parts. The surface fills the width it is given.
///
/// The toast is a live region, so a screen reader announces it when it
/// appears.
class DsToast extends StatelessWidget {
  const DsToast({
    super.key,
    required this.title,
    this.description,
    this.icon,
    this.appearance = DsToastAppearance.defaultAppearance,
    this.type = DsToastType.neutral,
    this.actions = const <Widget>[],
  });

  /// The title, `Toast.Title`.
  final String title;

  /// The description below the title, `Toast.Description`; none when null.
  final String? description;

  /// The leading icon, chosen by the app as React's consumer gives an `<svg>`.
  /// The toast sizes and colours it; it is hidden from assistive technology.
  final Widget? icon;

  /// Defaults to [DsToastAppearance.defaultAppearance], as in Toast.props.json.
  final DsToastAppearance appearance;

  /// Defaults to [DsToastType.neutral], a toast with no type on the web.
  final DsToastType type;

  /// The buttons, usually [DsButton]s. At most one in the default appearance,
  /// below the description (`Toast.Action`); in the card, a second row in
  /// equal parts.
  final List<Widget> actions;

  /// The surface: background, border, radius and shadow; tests read it.
  @visibleForTesting
  static const Key surfaceKey = ValueKey<String>('DsToast.surface');

  /// The icon with its end margin; tests read it.
  @visibleForTesting
  static const Key iconSlotKey = ValueKey<String>('DsToast.iconSlot');

  /// The box around the icon glyph, a circle in the card; tests read it.
  @visibleForTesting
  static const Key iconBoxKey = ValueKey<String>('DsToast.iconBox');

  /// The column of the title and the description; tests read it.
  @visibleForTesting
  static const Key contentKey = ValueKey<String>('DsToast.content');

  /// The space above the actions; tests read it.
  @visibleForTesting
  static const Key actionsKey = ValueKey<String>('DsToast.actions');

  @override
  Widget build(BuildContext context) {
    final DsColors colors =
        Theme.of(context).extension<DsColors>() ?? DsColors.fallback;
    final bool card = appearance == DsToastAppearance.card;
    assert(
      card || actions.length <= 1,
      "The default toast holds one action, as React's Toast.Action; "
      'the contract gives no space between two.',
    );

    // The icon's colour: `.root > svg`, then `[data-type]`.
    final Color iconColor = switch (type) {
      DsToastType.neutral => colors.textDefault,
      DsToastType.success => colors.successText,
      DsToastType.warning => colors.warningText,
      DsToastType.danger => colors.dangerText,
    };
    final double iconSize = card ? DsSize.s24 : DsSize.s20;

    // `font-family` is set on the root and inherited, as in CSS.
    final TextStyle titleStyle = _text(
      color: colors.textDefault,
      fontSize: card ? DsFontSize.f16 : DsFontSize.f14,
      fontWeight: card ? DsFontWeight.f700 : DsFontWeight.f600,
      lineHeight: card ? DsLineHeight.l24 : DsLineHeight.l20,
    );
    final TextStyle descriptionStyle = _text(
      color: colors.textMuted,
      fontSize: DsFontSize.f14,
      fontWeight: DsFontWeight.f400,
      lineHeight: DsLineHeight.l20,
    );

    final Widget? glyph = icon;
    final Widget? iconSlot = glyph == null
        ? null
        : Padding(
            key: iconSlotKey,
            // The card's icon adds 4 to the row's 12: 16 to the text.
            padding: EdgeInsetsDirectional.only(end: card ? DsSpacing.s4 : 0),
            child: DecoratedBox(
              key: iconBoxKey,
              // The card draws the glyph in a brand-subtle circle; the
              // default toast draws the glyph alone.
              decoration: card
                  ? BoxDecoration(
                      color: colors.brandSubtle,
                      borderRadius: BorderRadius.circular(DsRadius.full),
                    )
                  : const BoxDecoration(),
              child: Padding(
                padding: EdgeInsets.all(card ? DsSpacing.s12 : 0),
                child: ExcludeSemantics(
                  child: IconTheme.merge(
                    data: IconThemeData(color: iconColor, size: iconSize),
                    child: SizedBox.square(dimension: iconSize, child: glyph),
                  ),
                ),
              ),
            ),
          );

    final String? text = description;
    final Widget content = Column(
      key: contentKey,
      mainAxisSize: MainAxisSize.min,
      crossAxisAlignment: CrossAxisAlignment.start,
      spacing: DsSpacing.s4,
      children: <Widget>[
        Text(title, style: titleStyle),
        if (text != null) Text(text, style: descriptionStyle),
        // `.action`: `spacing.8` further below than the content's gap.
        if (!card && actions.isNotEmpty)
          Padding(
            key: actionsKey,
            padding: const EdgeInsets.only(top: DsSpacing.s8),
            child: Wrap(children: actions),
          ),
      ],
    );

    // The icon and the text, side by side, `spacing.12` apart.
    final Widget line = Row(
      crossAxisAlignment: card
          ? CrossAxisAlignment.center
          : CrossAxisAlignment.start,
      spacing: DsSpacing.s12,
      children: <Widget>[
        ?iconSlot,
        Expanded(child: content),
      ],
    );

    final Widget body = card && actions.isNotEmpty
        ? Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.stretch,
            spacing: DsSpacing.s16,
            children: <Widget>[
              line,
              // The second line: the buttons in equal parts (`flex: 1 1 0`),
              // `spacing.12` apart, with no margin of their own.
              Padding(
                key: actionsKey,
                padding: EdgeInsets.zero,
                child: Row(
                  spacing: DsSpacing.s12,
                  children: <Widget>[
                    for (final Widget action in actions)
                      Expanded(child: action),
                  ],
                ),
              ),
            ],
          )
        : line;

    // The CSS box is `border-box`: the border is drawn inside the padding.
    // The card has no border (`border: 0`): none is drawn, where a Flutter
    // side of width 0 would draw a hairline.
    final BorderSide border = card
        ? BorderSide.none
        : BorderSide(color: colors.borderDefault, width: DsBorderWidth.b1);
    final double padding = card ? DsSpacing.s20 : DsSpacing.s16;

    return Semantics(
      container: true,
      liveRegion: true,
      child: DecoratedBox(
        key: surfaceKey,
        decoration: BoxDecoration(
          color: colors.surfaceOverlay,
          border: Border.fromBorderSide(border),
          borderRadius: BorderRadius.circular(
            card ? DsRadius.r24 : DsRadius.r8,
          ),
          boxShadow: DsShadow.lg,
        ),
        child: Padding(
          padding: EdgeInsets.all(padding + border.width),
          child: DsTextStyleScope(
            style: const TextStyle(fontFamily: DsFontFamily.sans),
            child: body,
          ),
        ),
      ),
    );
  }
}

/// A text style from tokens: CSS line-height in pixels, with the leading split
/// above and below. The font family is inherited from the root.
TextStyle _text({
  required Color color,
  required double fontSize,
  required FontWeight fontWeight,
  required double lineHeight,
}) => TextStyle(
  color: color,
  fontSize: fontSize,
  fontWeight: fontWeight,
  height: lineHeight / fontSize,
  leadingDistribution: TextLeadingDistribution.even,
);
