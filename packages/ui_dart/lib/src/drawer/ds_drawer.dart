// Hand-written. Mirrors `Drawer.Popup` of the React library
// (packages/react/src/drawer) and the parts inside it: `Drawer.Title` and
// `Drawer.Description`. Base UI's `data-swipe-direction` is `side`, and every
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
/// A column: the [title], the [description], then the [child]. On the
/// [DsDrawerSide.right] side it is `panel-width.xs` wide (never wider than
/// its parent) and as tall as its parent, rounded on its left corners. On the
/// [DsDrawerSide.bottom] side it is as wide as its parent and rounded on its
/// top corners. Each child it draws stretches across the surface.
///
/// The surface scopes a route for assistive technology, and the title names
/// it, as a Material dialog does.
class DsDrawer extends StatelessWidget {
  const DsDrawer({
    super.key,
    this.side = DsDrawerSide.bottom,
    this.title,
    this.description,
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

  /// The content below the description, as React's `Drawer.Content` holds it;
  /// none when null.
  final Widget? child;

  /// The surface: background, border, radius and shadow; tests read it.
  @visibleForTesting
  static const Key surfaceKey = ValueKey<String>('DsDrawer.surface');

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
    final Widget? content = child;

    // The popup's flex column. The bottom side centres its first child, the
    // handle, and stretches every other; the handle is not drawn here (it is
    // not a Base UI part and the contract records no value for it), so every
    // child drawn stretches, as on the right side.
    final Widget column = Column(
      mainAxisSize: MainAxisSize.min,
      crossAxisAlignment: CrossAxisAlignment.stretch,
      spacing: right ? DsSpacing.s24 : DsSpacing.s16,
      children: <Widget>[
        if (heading != null)
          Semantics(
            container: true,
            header: true,
            namesRoute: true,
            child: DsTextStyleScope(style: titleStyle, child: heading),
          ),
        if (text != null)
          DsTextStyleScope(style: descriptionStyle, child: text),
        ?content,
      ],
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
