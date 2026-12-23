// Hand-written. Mirrors `Card` of the React library (packages/react/src/card):
// a generic surface with the same own props, `variant` and `tone`, with the
// same values and defaults as Card.props.json (ADR 0020, rule 9; ADR 0015,
// rule 2), and the same parts as named parameters (rule 18): `leading`,
// `title`, `description` and `trailing` are `Card.Header`, `child` is the
// content and `footer` is `Card.Footer`. Card has no behaviour (rule 2), so
// neither has this widget: no gesture, no focus and no state. Every value comes
// from the cells of Card.style.json, read as tokens (ADR 0015, rule 4). Tests
// generated from Card.style.json check each cell: test/card/, and the manifest
// beside this file says which cells are implemented.

import 'package:ds_tokens/ds_tokens.dart';
import 'package:material_ui/material_ui.dart';

import '../ds_text_style_scope.dart';

/// How the card separates from the background: Card.props.json `variant`.
enum DsCardVariant { outlined, elevated }

/// The colour of the border: Card.props.json `tone`.
enum DsCardTone { neutral, success }

/// A generic surface styled from the design tokens.
///
/// [variant] chooses how the card separates from the background: `outlined`
/// with a border, `elevated` with a shadow and no border. [tone] is the colour
/// of the border, so it is read only with [DsCardVariant.outlined]: with
/// [DsCardVariant.elevated] there is no border and [tone] is ignored, with no
/// error and no visual change (ADR 0020, rule 12).
///
/// [tone] is appearance only: it adds no semantics, text or icon, so the
/// content must carry any meaning, such as "done" (WCAG 1.4.1).
///
/// Every part is optional (ADR 0020, rules 15 and 18). The header is a row:
/// [leading], then [title] above [description], then [trailing], `spacing.16`
/// apart, the texts taking the remaining width so [trailing] sits at the end.
/// Below it the [child], then the [footer], aligned to the end. The header, the
/// child and the footer are `spacing.8` apart. [title] takes
/// `typography.title.sm` in `color.text.default` and [description]
/// `typography.body.md` in `color.text.muted` (rule 20). The title is not a
/// heading, as `Card.Title` is a `<div>`: wrap it in `Semantics(header: true)`
/// for one.
///
/// The header needs a [title] or a [description]: [leading] and [trailing]
/// are placed on the sides of the texts. With neither text, React does not
/// place them as sides (it stacks them in one column), so the two platforms
/// differ and the result is not the design's.
///
/// The card is not interactive: it takes no gesture and no focus. With only a
/// [child] it sizes to that child plus the padding and, when outlined, the
/// border, as an unsized CSS `border-box` does. With any other part it fills
/// the width its parent gives it, as the CSS block card does, and every part
/// stretches across it; like a Column with an Expanded child, it then needs a
/// bounded width.
class DsCard extends StatelessWidget {
  const DsCard({
    super.key,
    this.leading,
    this.title,
    this.description,
    this.trailing,
    this.child,
    this.footer,
    this.variant = DsCardVariant.outlined,
    this.tone = DsCardTone.neutral,
  });

  /// What comes before the texts in the header, such as a checkbox; none when
  /// null. Content before `Card.Title` in `Card.Header`.
  final Widget? leading;

  /// The main text, `Card.Title`; none when null. It takes the title's text
  /// style.
  final Widget? title;

  /// The secondary text below the title, `Card.Description`; none when null.
  /// It takes the description's text style.
  final Widget? description;

  /// What comes after the texts in the header, such as a badge; none when
  /// null. Content after `Card.Description` in `Card.Header`.
  final Widget? trailing;

  /// The content between the header and the footer: React's children that are
  /// not a part; none when null.
  final Widget? child;

  /// The footer, `Card.Footer`, aligned to the end; none when null.
  final Widget? footer;

  /// Defaults to [DsCardVariant.outlined], as in Card.props.json.
  final DsCardVariant variant;

  /// Defaults to [DsCardTone.neutral], as in Card.props.json. Ignored with
  /// [DsCardVariant.elevated].
  final DsCardTone tone;

  /// The surface: background, border, radius and shadow; tests read it.
  @visibleForTesting
  static const Key surfaceKey = ValueKey<String>('DsCard.surface');

  /// The header row, `Card.Header`; tests read it.
  @visibleForTesting
  static const Key headerKey = ValueKey<String>('DsCard.header');

  /// The footer row, `Card.Footer`; tests read it.
  @visibleForTesting
  static const Key footerKey = ValueKey<String>('DsCard.footer');

  @override
  Widget build(BuildContext context) {
    final DsColors colors =
        Theme.of(context).extension<DsColors>() ?? DsColors.fallback;
    final bool outlined = variant == DsCardVariant.outlined;

    // `.root[data-ds-variant='outlined']`, and with `data-ds-tone='success'`
    // the border is `color.success.default`, a fill role, by the owner's
    // choice over `color.success.border` (ADR 0020, rule 11): a change to that
    // fill changes this border too. `elevated` has `border: 0`: no border is
    // drawn, because a Flutter side of width 0 draws a hairline where CSS draws
    // nothing.
    final BorderSide border = outlined
        ? BorderSide(
            color: tone == DsCardTone.success
                ? colors.successDefault
                : colors.borderDefault,
            width: DsBorderWidth.b2,
          )
        : BorderSide.none;

    // The CSS box is `border-box` with no size of its own, so it is the content
    // plus the padding plus the border: the border is drawn inside the edge
    // and the padding starts after it.
    return DecoratedBox(
      key: surfaceKey,
      decoration: BoxDecoration(
        color: colors.surfaceDefault,
        border: Border.fromBorderSide(border),
        borderRadius: BorderRadius.circular(DsRadius.r24),
        // `.root[data-ds-variant='elevated']`.
        boxShadow: outlined ? null : DsShadow.md,
      ),
      child: Padding(
        padding: EdgeInsets.all(DsSpacing.s12 + border.width),
        // The root sets no text style, so the content inherits the ambient
        // one, but never its decoration (ADR 0015, rule 10).
        child: DsTextStyleScope(child: _content(colors)),
      ),
    );
  }

  /// The card's flex column: the header, the child and the footer,
  /// `spacing.8` apart (ADR 0020, rule 19). A card with only a [child] is that
  /// child, laid out as before the parts existed.
  Widget _content(DsColors colors) {
    final Widget? header = _header(colors);
    final Widget? foot = footer;
    final Widget? content = child;
    if (header == null && foot == null) return content ?? const SizedBox();

    // The CSS card is a block, as wide as its container, and its flex column
    // stretches each child across it: the column fills the width the parent
    // gives and stretches every part.
    return Column(
      mainAxisSize: MainAxisSize.min,
      crossAxisAlignment: CrossAxisAlignment.stretch,
      spacing: DsSpacing.s8,
      children: <Widget>[
        ?header,
        ?content,
        if (foot != null)
          // `.footer`: a row with its content aligned to the end.
          Align(
            key: footerKey,
            alignment: AlignmentDirectional.centerEnd,
            child: foot,
          ),
      ],
    );
  }

  /// `Card.Header`: [leading], the texts stacked, then [trailing],
  /// `spacing.16` apart and centred on each other; null when it has none.
  Widget? _header(DsColors colors) {
    final Widget? before = leading;
    final Widget? after = trailing;
    final Widget? heading = title;
    final Widget? text = description;
    if (before == null && after == null && heading == null && text == null) {
      return null;
    }

    final bool hasText = heading != null || text != null;
    // The title above the description, with no space between them (the
    // header's row gap is 0).
    final Widget? texts = hasText
        ? Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: <Widget>[
              if (heading != null)
                DsTextStyleScope(
                  style: _text(
                    color: colors.textDefault,
                    fontSize: DsFontSize.f18,
                    fontWeight: DsFontWeight.f700,
                    lineHeight: DsLineHeight.l24,
                  ),
                  child: heading,
                ),
              if (text != null)
                DsTextStyleScope(
                  style: _text(
                    color: colors.textMuted,
                    fontSize: DsFontSize.f14,
                    fontWeight: DsFontWeight.f400,
                    lineHeight: DsLineHeight.l20,
                  ),
                  child: text,
                ),
            ],
          )
        : null;

    return Row(
      key: headerKey,
      spacing: DsSpacing.s16,
      children: <Widget>[
        ?before,
        // The text column takes the remaining width, so [trailing] sits at
        // the end, as the CSS grid's `minmax(0, 1fr)` column.
        if (texts != null) Expanded(child: texts),
        ?after,
      ],
    );
  }
}

/// A text style from tokens: CSS line-height in pixels, with the leading split
/// above and below, in `font-family.sans`, which `.title` and `.description`
/// set.
TextStyle _text({
  required Color color,
  required double fontSize,
  required FontWeight fontWeight,
  required double lineHeight,
}) => TextStyle(
  color: color,
  fontFamily: DsFontFamily.sans,
  fontSize: fontSize,
  fontWeight: fontWeight,
  height: lineHeight / fontSize,
  leadingDistribution: TextLeadingDistribution.even,
);
