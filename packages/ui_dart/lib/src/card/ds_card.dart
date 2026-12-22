// Hand-written. Mirrors `Card` of the React library (packages/react/src/card):
// a generic surface with the same own props, `variant` and `tone`, with the
// same values and defaults as Card.props.json (ADR 0020, rule 9; ADR 0015,
// rule 2). Card has no behaviour and no parts (ADR 0020, rules 2 and 3), so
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
/// content of [child] must carry any meaning, such as "done" (WCAG 1.4.1).
///
/// The card is not interactive: it takes no gesture and no focus. It sizes to
/// its [child] plus the padding and, when outlined, the border, as an unsized
/// CSS `border-box` does.
class DsCard extends StatelessWidget {
  const DsCard({
    super.key,
    required this.child,
    this.variant = DsCardVariant.outlined,
    this.tone = DsCardTone.neutral,
  });

  /// The content: React's children.
  final Widget child;

  /// Defaults to [DsCardVariant.outlined], as in Card.props.json.
  final DsCardVariant variant;

  /// Defaults to [DsCardTone.neutral], as in Card.props.json. Ignored with
  /// [DsCardVariant.elevated].
  final DsCardTone tone;

  /// The surface: background, border, radius and shadow; tests read it.
  @visibleForTesting
  static const Key surfaceKey = ValueKey<String>('DsCard.surface');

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

    // The CSS box is `border-box` with no size of its own, so it is the child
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
        padding: EdgeInsets.all(DsSpacing.s16 + border.width),
        // The CSS sets no text style, so the content inherits the ambient
        // one, but never its decoration (ADR 0015, rule 10).
        child: DsTextStyleScope(child: child),
      ),
    );
  }
}
