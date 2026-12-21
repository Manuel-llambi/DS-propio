// Hand-written. Mirrors `CheckboxChip` of the React library
// (packages/react/src/checkbox-chip): a checkbox inside a pill, where the whole
// pill toggles (ADR 0019, rule 8). CheckboxChip has no prop of its own (rule 4),
// so neither has this widget: `value`, `onChanged` and `child` stand for Base
// UI's `checked`, `onCheckedChange` and the label text given as children. Every
// value comes from the cells of CheckboxChip.style.json, read as tokens (ADR
// 0015, rule 4). Tests generated from CheckboxChip.style.json check each cell:
// test/checkbox_chip/, and the manifest beside this file says which cells are
// implemented.

import 'package:ds_tokens/ds_tokens.dart';
import 'package:material_ui/material_ui.dart';

/// A checkbox inside a pill, styled from the design tokens.
///
/// The pill (`.root` in the CSS Module) draws the border, the background, the
/// focus ring and the label; the box inside it (`.box`) carries the state and
/// draws the check (`.indicator`) while [value] is true. As in React, the pill
/// reads the box's state: checked, focus and disabled. A tap anywhere on the
/// pill, or Space or Enter while it has focus, calls [onChanged] with the
/// opposite of [value].
class DsCheckboxChip extends StatefulWidget {
  const DsCheckboxChip({
    super.key,
    required this.value,
    required this.onChanged,
    required this.child,
  });

  /// Whether the box is checked: Base UI's `checked`, `data-checked`.
  final bool value;

  /// Called with the new value when the chip is toggled; null disables the
  /// chip, the equivalent of Base UI's `disabled` and `data-disabled`.
  final ValueChanged<bool>? onChanged;

  /// The label, usually a [Text]: React's children, drawn after the box. It is
  /// also the checkbox's accessible name.
  final Widget child;

  /// The pill that draws the border and the background; tests read it.
  @visibleForTesting
  static const Key pillKey = ValueKey<String>('DsCheckboxChip.pill');

  /// The box that draws the pill's focus ring outside its edge; tests read it.
  @visibleForTesting
  static const Key focusRingKey = ValueKey<String>('DsCheckboxChip.focusRing');

  /// The box that holds the pill's minimum height; tests read it.
  @visibleForTesting
  static const Key minHeightKey = ValueKey<String>('DsCheckboxChip.minHeight');

  /// The checkbox, `.box` in the CSS Module; tests read it.
  @visibleForTesting
  static const Key boxKey = ValueKey<String>('DsCheckboxChip.box');

  /// The area inside the box's border, where the check is centred; tests read
  /// it.
  @visibleForTesting
  static const Key boxContentKey = ValueKey<String>(
    'DsCheckboxChip.boxContent',
  );

  /// The check, `.indicator` in the CSS Module, mounted only while checked;
  /// tests read it.
  @visibleForTesting
  static const Key indicatorKey = ValueKey<String>('DsCheckboxChip.indicator');

  /// The label, after the box; tests read it.
  @visibleForTesting
  static const Key labelKey = ValueKey<String>('DsCheckboxChip.label');

  @override
  State<DsCheckboxChip> createState() => _DsCheckboxChipState();
}

class _DsCheckboxChipState extends State<DsCheckboxChip> {
  bool _focusVisible = false;

  bool get _enabled => widget.onChanged != null;

  void _toggle() {
    final ValueChanged<bool>? onChanged = widget.onChanged;
    if (onChanged != null) onChanged(!widget.value);
  }

  /// `:focus-visible`: focused, and focus is being shown, which Flutter does
  /// when the keyboard last moved it.
  void _onShowFocusHighlight(bool visible) {
    if (mounted && visible != _focusVisible) {
      setState(() => _focusVisible = visible);
    }
  }

  @override
  Widget build(BuildContext context) {
    final DsColors colors =
        Theme.of(context).extension<DsColors>() ?? DsColors.fallback;
    final bool enabled = _enabled;
    final bool checked = widget.value;
    final BorderRadius pillRadius = BorderRadius.circular(DsRadius.full);

    // `.box`, and `.box[data-checked]`: a `success.default` fill and a
    // transparent border, so the box keeps its size.
    final Widget box = SizedBox(
      key: DsCheckboxChip.boxKey,
      width: DsSize.s24,
      height: DsSize.s24,
      child: DecoratedBox(
        decoration: BoxDecoration(
          color: checked ? colors.successDefault : colors.bgDefault,
          border: Border.all(
            color: checked ? Colors.transparent : colors.borderStrong,
            width: DsBorderWidth.b2,
          ),
          borderRadius: BorderRadius.circular(DsRadius.r6),
        ),
        // CSS `border-box` with `padding: 0`: the content starts right after
        // the border.
        child: Padding(
          padding: const EdgeInsets.all(DsBorderWidth.b2),
          child: Center(
            key: DsCheckboxChip.boxContentKey,
            // `Checkbox.Indicator` is mounted only while checked. The check is
            // decorative: the box's state is announced, not the icon.
            child: checked
                ? ExcludeSemantics(
                    child: IconTheme.merge(
                      data: IconThemeData(
                        color: colors.successOn,
                        size: DsSize.s16,
                      ),
                      child: const SizedBox.square(
                        dimension: DsSize.s16,
                        child: Icon(
                          Icons.check,
                          key: DsCheckboxChip.indicatorKey,
                        ),
                      ),
                    ),
                  )
                : null,
          ),
        ),
      ),
    );

    final TextStyle labelStyle = TextStyle(
      color: colors.textDefault,
      fontFamily: DsFontFamily.sans,
      fontSize: DsFontSize.f16,
      fontWeight: DsFontWeight.f700,
      // CSS line-height in pixels, with the leading split above and below.
      height: DsLineHeight.l24 / DsFontSize.f16,
      leadingDistribution: TextLeadingDistribution.even,
    );

    Widget result = Row(
      mainAxisSize: MainAxisSize.min,
      spacing: DsSpacing.s8,
      children: <Widget>[
        box,
        Flexible(
          child: KeyedSubtree(
            key: DsCheckboxChip.labelKey,
            child: DefaultTextStyle.merge(
              style: labelStyle,
              child: widget.child,
            ),
          ),
        ),
      ],
    );

    // The CSS box is `border-box`: the border is drawn inside the edge and the
    // padding starts after it.
    result = DecoratedBox(
      key: DsCheckboxChip.pillKey,
      decoration: BoxDecoration(
        color: colors.surfaceRaised,
        border: Border.all(
          // `.root:has(> .box[data-checked])`.
          color: checked ? colors.successBorder : colors.borderDefault,
          width: DsBorderWidth.b2,
        ),
        borderRadius: pillRadius,
      ),
      child: Padding(
        padding: const EdgeInsets.fromLTRB(
          DsBorderWidth.b2 + DsSpacing.s10,
          DsBorderWidth.b2 + DsSpacing.s10,
          DsBorderWidth.b2 + DsSpacing.s16,
          DsBorderWidth.b2 + DsSpacing.s10,
        ),
        child: result,
      ),
    );

    result = ConstrainedBox(
      key: DsCheckboxChip.minHeightKey,
      constraints: const BoxConstraints(minHeight: DsSize.s44),
      child: result,
    );

    // `.root:has(> .box:focus-visible)`: the pill draws the ring, a stroke
    // outside the edge with no gap (outline-offset 0), following the radius.
    // The box is always there, so showing the ring never rebuilds the pill.
    result = DecoratedBox(
      key: DsCheckboxChip.focusRingKey,
      position: DecorationPosition.foreground,
      decoration: enabled && _focusVisible
          ? ShapeDecoration(
              shape: RoundedRectangleBorder(
                borderRadius: pillRadius,
                side: BorderSide(
                  color: colors.borderFocus,
                  width: DsBorderWidth.b2,
                  strokeAlign: BorderSide.strokeAlignOutside,
                ),
              ),
            )
          : const BoxDecoration(),
      child: result,
    );

    // The pill is the control: one focus stop, toggled by a tap anywhere on it
    // or by Space and Enter (the app's default shortcuts, `ActivateIntent`).
    result = FocusableActionDetector(
      enabled: enabled,
      mouseCursor: enabled
          ? SystemMouseCursors.click
          : SystemMouseCursors.forbidden,
      onShowFocusHighlight: _onShowFocusHighlight,
      actions: <Type, Action<Intent>>{
        ActivateIntent: CallbackAction<ActivateIntent>(
          onInvoke: (_) => _toggle(),
        ),
        ButtonActivateIntent: CallbackAction<ButtonActivateIntent>(
          onInvoke: (_) => _toggle(),
        ),
      },
      child: GestureDetector(
        behavior: HitTestBehavior.opaque,
        onTap: enabled ? _toggle : null,
        child: result,
      ),
    );

    // A checkbox named by its label, as Base UI names the box from the
    // wrapping <label>.
    result = MergeSemantics(
      child: Semantics(
        checked: checked,
        enabled: enabled,
        onTap: enabled ? _toggle : null,
        child: result,
      ),
    );

    // `.root:has(> .box[data-disabled])`: the whole pill, box and label.
    if (!enabled) result = Opacity(opacity: DsOpacity.o40, child: result);
    return result;
  }
}
