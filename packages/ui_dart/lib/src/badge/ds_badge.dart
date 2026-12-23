// Hand-written. Mirrors `Badge` of the React library (packages/react/src/badge):
// a short piece of data in a pill, with the same own prop, `icon` (ADR 0022,
// rule 9; ADR 0015, rule 2). Badge has no behaviour and one appearance (ADR
// 0022, rules 2 and 3), so neither has this widget: no gesture, no focus, no
// state and no axis. Every value comes from the cells of Badge.style.json, read
// as tokens (ADR 0015, rule 4). Tests generated from Badge.style.json check each
// cell: test/badge/, and the manifest beside this file says which cells are
// implemented.

import 'package:ds_tokens/ds_tokens.dart';
import 'package:material_ui/material_ui.dart';

import '../ds_text_style_scope.dart';

/// A short piece of data in a pill, styled from the design tokens.
///
/// [child] is the text, React's children; it must carry the meaning on its
/// own. [icon] is drawn before it, sized and coloured by the badge, and hidden
/// from assistive technology, as `aria-hidden` hides it on the web: a badge
/// with only an icon is not supported (ADR 0022, rule 5).
///
/// The badge is not interactive: it takes no gesture and no focus, and it
/// announces nothing, with no live region (ADR 0022, rule 6). It sizes to its
/// content plus the padding, on one line, as an inline-flex box with
/// `white-space: nowrap` does.
class DsBadge extends StatelessWidget {
  const DsBadge({super.key, required this.child, this.icon});

  /// The text, usually a [Text]: React's children.
  final Widget child;

  /// An optional icon before the text: React's `icon`. It is decorative.
  final Widget? icon;

  /// The pill: background and radius; tests read it.
  @visibleForTesting
  static const Key surfaceKey = ValueKey<String>('DsBadge.surface');

  /// The icon part, `.icon` in the CSS Module, present only with an [icon];
  /// tests read it.
  @visibleForTesting
  static const Key iconKey = ValueKey<String>('DsBadge.icon');

  /// The text, after the icon; tests read it.
  @visibleForTesting
  static const Key labelKey = ValueKey<String>('DsBadge.label');

  @override
  Widget build(BuildContext context) {
    final DsColors colors =
        Theme.of(context).extension<DsColors>() ?? DsColors.fallback;
    final Widget? icon = this.icon;

    // `typography.label.md` (ADR 0022, rule 7), which the CSS writes as its
    // four primitives. CSS line-height in pixels, with the leading split
    // above and below.
    final TextStyle labelStyle = DsTypography.labelMd.copyWith(
      color: colors.textDefault,
      leadingDistribution: TextLeadingDistribution.even,
    );

    // `.root`: an inline-flex row, centred, with the gap between the icon and
    // the text.
    return DecoratedBox(
      key: surfaceKey,
      decoration: BoxDecoration(
        color: colors.brandSubtle,
        borderRadius: BorderRadius.circular(DsRadius.full),
      ),
      child: Padding(
        padding: const EdgeInsets.symmetric(
          vertical: DsSpacing.s4,
          horizontal: DsSpacing.s12,
        ),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          spacing: DsSpacing.s6,
          children: <Widget>[
            // `.icon`, and `.icon > svg`: `text.default`, `size.16`. Hidden
            // from assistive technology, as `aria-hidden` on the web.
            if (icon != null)
              ExcludeSemantics(
                key: iconKey,
                child: IconTheme.merge(
                  data: IconThemeData(
                    color: colors.textDefault,
                    size: DsSize.s16,
                  ),
                  child: SizedBox.square(dimension: DsSize.s16, child: icon),
                ),
              ),
            // `white-space: nowrap`: one line, never wrapped.
            Flexible(
              child: KeyedSubtree(
                key: labelKey,
                child: DsTextStyleScope(
                  style: labelStyle,
                  softWrap: false,
                  child: child,
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
