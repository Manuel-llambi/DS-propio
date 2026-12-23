// Hand-written. Mirrors `Drawer.Popup` of the React library
// (packages/react/src/drawer) and the parts inside it: `Drawer.Title` and
// `Drawer.Description`, and our own `Drawer.Grabber` (ADR 0023) and
// `Drawer.Header` (ADR 0024), as the parameters `showGrabber` and `trailing`.
// Base UI's `data-swipe-direction` is `side`, and every
// value comes from the cells of Drawer.style.json, read as tokens (ADR 0015,
// rule 4). Tests generated from Drawer.style.json check each cell:
// test/drawer/, and the manifest beside this file says which cells are
// implemented.
//
// Only the surface: no backdrop, no viewport, no swipe, no stacking order and
// no manager. The app presents it with Material (`showModalBottomSheet`,
// `Scaffold.endDrawer`) and decides when it goes away.

import 'package:ds_tokens/ds_tokens.dart';
import 'package:material_ui/material_ui.dart';

import '../ds_text_style_scope.dart';

/// The edge the drawer sits against: Base UI's `data-swipe-direction` on
/// `Drawer.Popup`, set from `Drawer.Root`'s `swipeDirection`.
///
/// [right] is `'right'` and [bottom] is `'down'`, Base UI's default. `'left'`
/// and `'up'` are not drawn by the design, so they are not offered.
enum DsDrawerSide { right, bottom }

/// A drawer surface styled from the design tokens.
///
/// A column: on the [DsDrawerSide.bottom] side the grabber when [showGrabber]
/// is true, then the header, then the [child]. The header is a row: the
/// [title] above the [description], `spacing.4` apart, taking the remaining
/// width, and the [trailing] after them, `spacing.16` away and centred on
/// them. On the
/// [DsDrawerSide.right] side it is `panel-width.xs` wide (never wider than
/// its parent) and as tall as its parent, rounded on its left corners. On the
/// [DsDrawerSide.bottom] side it is as wide as its parent and rounded on its
/// top corners. The grabber is centred; every other child stretches across the
/// surface.
///
/// The surface scopes a route for assistive technology, and the title names
/// it, as a Material dialog does.
class DsDrawer extends StatelessWidget {
  const DsDrawer({
    super.key,
    this.side = DsDrawerSide.bottom,
    this.title,
    this.description,
    this.trailing,
    this.showGrabber = false,
    this.child,
  });

  /// Defaults to [DsDrawerSide.bottom], as Base UI's `swipeDirection`
  /// defaults to `'down'`.
  final DsDrawerSide side;

  /// The title, `Drawer.Title`; none when null. It takes the title's text
  /// style, is a heading and names the drawer.
  final Widget? title;

  /// The description below the title, `Drawer.Description`; none when null.
  /// It takes the description's text style.
  final Widget? description;

  /// What comes after the texts in the header, such as a count or a close
  /// button; none when null. Content after `Drawer.Description` in
  /// `Drawer.Header` (ADR 0024, rule 10). It takes no text style of the
  /// drawer's: give it one. Ignored without a [title] or a [description], as
  /// in `DsCard`.
  final Widget? trailing;

  /// Whether to draw the grabber, the bar that shows the bottom drawer can be
  /// dragged: `Drawer.Grabber` placed as the popup's first child (ADR 0023,
  /// rule 8). Decorative and excluded from semantics; it takes no gesture.
  /// Ignored on the [DsDrawerSide.right] side. Defaults to false.
  final bool showGrabber;

  /// The content below the header, as React's `Drawer.Content` holds it; none
  /// when null.
  final Widget? child;

  /// The surface: background, border, radius and shadow; tests read it.
  @visibleForTesting
  static const Key surfaceKey = ValueKey<String>('DsDrawer.surface');

  /// The grabber's bar; tests read it.
  @visibleForTesting
  static const Key grabberKey = ValueKey<String>('DsDrawer.grabber');

  /// The header row; tests read it.
  @visibleForTesting
  static const Key headerKey = ValueKey<String>('DsDrawer.header');

  @override
  Widget build(BuildContext context) {
    final DsColors colors =
        Theme.of(context).extension<DsColors>() ?? DsColors.fallback;
    final bool right = side == DsDrawerSide.right;

    // `font-family` is set on the popup and inherited, as in CSS.
    final TextStyle titleStyle = _text(
      color: colors.textDefault,
      fontSize: DsFontSize.f20,
      fontWeight: DsFontWeight.f700,
      lineHeight: DsLineHeight.l28,
    );
    final TextStyle descriptionStyle = _text(
      color: colors.textMuted,
      fontSize: DsFontSize.f14,
      fontWeight: DsFontWeight.f400,
      lineHeight: DsLineHeight.l20,
    );

    final Widget? heading = title;
    final Widget? text = description;
    final Widget? after = trailing;
    final Widget? content = child;

    // `Drawer.Header`: the texts stacked, `spacing.4` apart (ADR 0024, rule
    // 6), in a column that takes the remaining width, as the CSS grid's
    // `minmax(0, 1fr)` column, and [trailing] after them, `spacing.16` away
    // and centred on them. No header without a text, so [trailing] alone is
    // ignored (rule 10).
    final Widget? header = heading == null && text == null
        ? null
        : Row(
            key: headerKey,
            spacing: DsSpacing.s16,
            children: <Widget>[
              Expanded(
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  spacing: DsSpacing.s4,
                  children: <Widget>[
                    if (heading != null)
                      Semantics(
                        container: true,
                        header: true,
                        namesRoute: true,
                        child: DsTextStyleScope(
                          style: titleStyle,
                          child: heading,
                        ),
                      ),
                    if (text != null)
                      DsTextStyleScope(style: descriptionStyle, child: text),
                  ],
                ),
              ),
              ?after,
            ],
          );

    // `Drawer.Grabber`, bottom side only (ADR 0023, rule 8): a bar the
    // popup centres, decorative, so excluded from semantics.
    final Widget? grabber = showGrabber && !right
        ? Center(
            child: ExcludeSemantics(
              child: SizedBox(
                key: grabberKey,
                width: DsSize.s40,
                height: DsSize.s4,
                child: DecoratedBox(
                  decoration: BoxDecoration(
                    color: colors.borderStrong,
                    borderRadius: const BorderRadius.all(
                      Radius.circular(DsRadius.full),
                    ),
                  ),
                ),
              ),
            ),
          )
        : null;

    // The popup's flex column. The bottom side centres its first child, the
    // grabber, and stretches every other, as the right side stretches all.
    final Widget column = Column(
      mainAxisSize: MainAxisSize.min,
      crossAxisAlignment: CrossAxisAlignment.stretch,
      spacing: right ? DsSpacing.s24 : DsSpacing.s16,
      children: <Widget>[?grabber, ?header, ?content],
    );

    // The CSS box is `border-box`: the border is drawn inside the padding.
    final BorderSide border = BorderSide(
      color: colors.borderSubtle,
      width: DsBorderWidth.b1,
    );
    final EdgeInsets padding = right
        ? const EdgeInsets.all(DsSpacing.s24)
        : const EdgeInsets.fromLTRB(
            DsSpacing.s24,
            DsSpacing.s12,
            DsSpacing.s24,
            DsSpacing.s24,
          );
    // Rounded only on the inner corners, the ones away from the edge.
    const Radius round = Radius.circular(DsRadius.r24);
    final BorderRadius radius = right
        ? const BorderRadius.only(topLeft: round, bottomLeft: round)
        : const BorderRadius.only(topLeft: round, topRight: round);

    final Widget surface = DecoratedBox(
      key: surfaceKey,
      decoration: BoxDecoration(
        color: colors.surfaceOverlay,
        border: Border.fromBorderSide(border),
        borderRadius: radius,
        boxShadow: DsShadow.xl,
      ),
      child: Padding(
        padding: padding + EdgeInsets.all(border.width),
        child: DsTextStyleScope(
          style: const TextStyle(fontFamily: DsFontFamily.sans),
          child: column,
        ),
      ),
    );

    return Semantics(
      scopesRoute: true,
      explicitChildNodes: true,
      child: LayoutBuilder(
        builder: (context, constraints) => SizedBox(
          // Right: `panel-width.xs`, and `max-width: 100%`, which the parent's
          // constraints enforce. Bottom: `width: 100%`. Right: `height: 100%`.
          // A percentage of an unbounded parent is `auto`, as in CSS: the
          // surface then takes its content's size.
          width: right
              ? DsPanelWidth.xs
              : (constraints.hasBoundedWidth ? constraints.maxWidth : null),
          height: right && constraints.hasBoundedHeight
              ? constraints.maxHeight
              : null,
          child: surface,
        ),
      ),
    );
  }
}

/// A text style from tokens: CSS line-height in pixels, with the leading split
/// above and below. The font family is inherited from the popup.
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
