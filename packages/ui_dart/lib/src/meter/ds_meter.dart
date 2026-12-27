// Hand-written. Mirrors `Meter.Root` of the React library (packages/react/src/meter)
// and the parts inside it, `Meter.Label`, `Meter.Value`, `Meter.Track` and
// `Meter.Indicator`; like the React Meter, it has no own prop (ADR 0015,
// rule 2). Every value comes from the cells of
// Meter.style.json, read as tokens (ADR 0015, rule 4). Tests generated from
// Meter.style.json check each cell: test/meter/, and the manifest beside this
// file says which cells are implemented.

import 'package:ds_tokens/ds_tokens.dart';
import 'package:material_ui/material_ui.dart';

import '../ds_text_style_scope.dart';

/// A measurement within a known range, styled from the design tokens.
///
/// [value], [min] and [max] are Base UI's: the indicator fills the share of
/// the track that [value] takes between [min] and [max], clamped to the
/// range. The indicator is always `color.brand.default`, whatever the value.
///
/// [label] is `Meter.Label`, drawn at the start of the row above the track.
/// [showValue] stands for placing `Meter.Value`, drawn at the end of that
/// row. The row is drawn only when it has a label or a value, as the CSS grid
/// places no row for parts that are not there.
///
/// The meter is announced as one node, named by [label], whose value is
/// [valueText] or, without one, the clamped share rounded to a whole percent;
/// the value part repeats it and is hidden from assistive technology, as
/// `aria-hidden` hides `Meter.Value` on the web.
///
/// As the CSS grid, the meter fills the width its parent gives it, so it
/// needs a bounded width.
class DsMeter extends StatelessWidget {
  const DsMeter({
    super.key,
    required this.value,
    this.min = 0,
    this.max = 100,
    this.label,
    this.showValue = false,
    this.valueText,
  });

  /// The measurement: Base UI's `value`.
  final double value;

  /// The lower bound of the range: Base UI's `min`, 0 by default.
  final double min;

  /// The upper bound of the range: Base UI's `max`, 100 by default.
  final double max;

  /// The name of the meter, usually a [Text]: `Meter.Label`'s children.
  final Widget? label;

  /// Whether `Meter.Value` is placed: the formatted value at the end of the
  /// row above the track. False by default.
  final bool showValue;

  /// The value as text, drawn by the value part and announced as the meter's
  /// value: Base UI's formatted value (`format`, `getAriaValueText`). Null
  /// gives the clamped share rounded to a whole percent, such as `32%`.
  final String? valueText;

  /// The grid: every part, and the font family; tests read it.
  @visibleForTesting
  static const Key rootKey = ValueKey<String>('DsMeter.root');

  /// `Meter.Label`, present only with a [label]; tests read it.
  @visibleForTesting
  static const Key labelKey = ValueKey<String>('DsMeter.label');

  /// `Meter.Value`, present only with [showValue]; tests read it.
  @visibleForTesting
  static const Key valueKey = ValueKey<String>('DsMeter.value');

  /// `Meter.Track`: background, radius and height; tests read it.
  @visibleForTesting
  static const Key trackKey = ValueKey<String>('DsMeter.track');

  /// `Meter.Indicator`: background and radius; tests read it.
  @visibleForTesting
  static const Key indicatorKey = ValueKey<String>('DsMeter.indicator');

  /// The share of the range [value] takes, from 0 to 100, as Base UI
  /// computes it: a range of no width, or a value that is not a number, is 0.
  double get _percentage {
    final double raw = (value - min) * 100 / (max - min);
    if (raw.isNaN) return 0;
    return raw.clamp(0, 100).toDouble();
  }

  @override
  Widget build(BuildContext context) {
    final DsColors colors =
        Theme.of(context).extension<DsColors>() ?? DsColors.fallback;
    final double percentage = _percentage;
    final String text = valueText ?? '${percentage.round()}%';
    final Widget? name = label;

    // `.indicator`: always the brand colour.
    final Color fill = colors.brandDefault;

    // `font-family` is set on the root and inherited, as in CSS.
    final TextStyle labelStyle = _text(
      color: colors.textDefault,
      fontWeight: DsFontWeight.f500,
    );
    final TextStyle valueStyle = _text(
      color: colors.textMuted,
      fontWeight: DsFontWeight.f400,
    );

    // `.root`'s first row: the label at the start, taking the `1fr` column,
    // and the value at the end, in the `auto` column, centred on each other
    // (`align-items: center`).
    final Widget? row = name == null && !showValue
        ? null
        : Row(
            children: <Widget>[
              Expanded(
                child: name == null
                    ? const SizedBox.shrink()
                    : KeyedSubtree(
                        key: labelKey,
                        child: DsTextStyleScope(style: labelStyle, child: name),
                      ),
              ),
              if (showValue)
                // `aria-hidden`: the meter's own value announces it.
                ExcludeSemantics(
                  key: valueKey,
                  child: DsTextStyleScope(style: valueStyle, child: Text(text)),
                ),
            ],
          );

    final BorderRadius pill = BorderRadius.circular(DsRadius.full);
    // `.track`, across both columns, clipping the indicator
    // (`overflow: hidden`). The indicator starts at the inline start and is
    // as wide as the share of the range, as Base UI's inline style sets it.
    final Widget track = DecoratedBox(
      key: trackKey,
      decoration: BoxDecoration(color: colors.bgMuted, borderRadius: pill),
      child: SizedBox(
        height: DsSize.s8,
        child: ClipRRect(
          borderRadius: pill,
          child: FractionallySizedBox(
            alignment: AlignmentDirectional.centerStart,
            widthFactor: percentage / 100,
            heightFactor: 1,
            child: DecoratedBox(
              key: indicatorKey,
              decoration: BoxDecoration(color: fill, borderRadius: pill),
            ),
          ),
        ),
      ),
    );

    // One node, as the root carries the meter's value, range and name
    // (`aria-labelledby` the label) on the web.
    return MergeSemantics(
      child: Semantics(
        value: text,
        minValue: _number(min),
        maxValue: _number(max),
        child: Column(
          key: rootKey,
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          spacing: DsSpacing.s8,
          children: <Widget>[?row, track],
        ),
      ),
    );
  }
}

/// The text style of a part: `font-size.14` and `line-height.20` for both,
/// with the root's font family.
TextStyle _text({required Color color, required FontWeight fontWeight}) =>
    TextStyle(
      color: color,
      fontFamily: DsFontFamily.sans,
      fontSize: DsFontSize.f14,
      fontWeight: fontWeight,
      // CSS line-height in pixels, with the leading split above and below.
      height: DsLineHeight.l20 / DsFontSize.f14,
      leadingDistribution: TextLeadingDistribution.even,
    );

/// A bound as `aria-valuemin` and `aria-valuemax` write it: `0`, not `0.0`.
String _number(double n) =>
    n == n.truncateToDouble() && n.isFinite ? '${n.toInt()}' : '$n';
