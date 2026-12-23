// Hand-written. Mirrors `Checkbox` of the React library
// (packages/react/src/checkbox): `Checkbox.Root`, the box, and
// `Checkbox.Indicator`, the icon drawn inside it. Its one own prop is `size`,
// with the same values and default as Checkbox.props.json (ADR 0015, rule 2);
// `value`, `indeterminate` and `onChanged` stand for Base UI's `checked`,
// `indeterminate` and `onCheckedChange`. Every value comes from the cells of
// Checkbox.style.json, read as tokens (ADR 0015, rule 4). Tests generated from
// Checkbox.style.json check each cell: test/checkbox/, and the manifest beside
// this file says which cells are implemented.

import 'package:ds_tokens/ds_tokens.dart';
import 'package:material_ui/material_ui.dart';

/// The box size, the indicator icon size, the border width and the corner
/// radius: Checkbox.props.json `size`. Colours and states are the same for
/// every value.
enum DsCheckboxSize { md, lg }

/// A checkbox, styled from the design tokens.
///
/// The box (`.root` in the CSS Module) draws the border, the background and
/// the focus ring; the icon inside it (`.indicator`) is drawn only while the
/// box is checked or indeterminate, as Base UI mounts `Checkbox.Indicator`.
/// A tap on the box, or Space or Enter while it has focus, calls [onChanged]
/// with the opposite of [value].
///
/// The checkbox has no label: on the web the label is the consumer's element,
/// not a part. Give it one as an app gives Material's `Checkbox` one.
class DsCheckbox extends StatefulWidget {
  const DsCheckbox({
    super.key,
    required this.value,
    required this.onChanged,
    this.indeterminate = false,
    this.size = DsCheckboxSize.md,
  });

  /// Whether the box is checked: Base UI's `checked`, `data-checked`.
  final bool value;

  /// Whether the box is indeterminate: Base UI's `indeterminate`,
  /// `data-indeterminate`. It wins over [value], which is then neither
  /// `data-checked` nor `data-unchecked`, as in Base UI.
  final bool indeterminate;

  /// Called with the new value when the box is toggled; null disables it, the
  /// equivalent of Base UI's `disabled` and `data-disabled`.
  final ValueChanged<bool>? onChanged;

  /// The box size, the icon size, the border width and the corner radius;
  /// React's `size`, `data-ds-size`.
  final DsCheckboxSize size;

  /// The box, `.root` in the CSS Module; tests read it.
  @visibleForTesting
  static const Key boxKey = ValueKey<String>('DsCheckbox.box');

  /// The area inside the box's border, where the icon is centred; tests read
  /// it.
  @visibleForTesting
  static const Key contentKey = ValueKey<String>('DsCheckbox.content');

  /// The box that draws the focus ring outside the edge; tests read it.
  @visibleForTesting
  static const Key focusRingKey = ValueKey<String>('DsCheckbox.focusRing');

  /// The icon, `.indicator` in the CSS Module, mounted only while checked or
  /// indeterminate; tests read it.
  @visibleForTesting
  static const Key indicatorKey = ValueKey<String>('DsCheckbox.indicator');

  @override
  State<DsCheckbox> createState() => _DsCheckboxState();
}

/// The measures of one size: Checkbox.style.json, the `root` and
/// `indicator>icon` cells with and without `size=lg`.
class _SizeSpec {
  const _SizeSpec({
    required this.box,
    required this.borderWidth,
    required this.radius,
    required this.icon,
  });

  final double box;
  final double borderWidth;
  final double radius;
  final double icon;
}

_SizeSpec _sizeSpec(DsCheckboxSize size) => switch (size) {
  DsCheckboxSize.md => const _SizeSpec(
    box: DsSize.s16,
    borderWidth: DsBorderWidth.b1,
    radius: DsRadius.r4,
    icon: DsSize.s12,
  ),
  DsCheckboxSize.lg => const _SizeSpec(
    box: DsSize.s44,
    borderWidth: DsBorderWidth.b2,
    radius: DsRadius.r12,
    icon: DsSize.s28,
  ),
};

class _DsCheckboxState extends State<DsCheckbox> {
  bool _focusVisible = false;
  bool _hovered = false;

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

  /// `:hover`, inside `@media (hover: hover)`: a pointer that can hover, such
  /// as a mouse, is over the box. A touch never hovers, as on the web.
  void _setHovered(bool hovered) {
    if (mounted && hovered != _hovered) {
      setState(() => _hovered = hovered);
    }
  }

  @override
  Widget build(BuildContext context) {
    final DsColors colors =
        Theme.of(context).extension<DsColors>() ?? DsColors.fallback;
    final _SizeSpec spec = _sizeSpec(widget.size);
    final bool enabled = _enabled;
    final bool indeterminate = widget.indeterminate;
    // Base UI sets `data-checked` or `data-unchecked` only when the box is not
    // indeterminate.
    final bool checked = widget.value && !indeterminate;
    final bool filled = checked || indeterminate;
    // Every hover rule is `:not([data-disabled])`.
    final bool hovered = enabled && _hovered;
    final BorderRadius radius = BorderRadius.circular(spec.radius);

    // `.root`; `.root[data-checked]` and `.root[data-indeterminate]`: a
    // `success.default` fill and a transparent border, so the box keeps its
    // size. On hover the fill is `success.hover`, and the unchecked border is
    // `text.subtle`.
    final Color background = filled
        ? (hovered ? colors.successHover : colors.successDefault)
        : colors.bgDefault;
    final Color borderColor = filled
        ? Colors.transparent
        : (hovered ? colors.textSubtle : colors.borderStrong);

    Widget result = SizedBox(
      key: DsCheckbox.boxKey,
      width: spec.box,
      height: spec.box,
      child: DecoratedBox(
        decoration: BoxDecoration(
          color: background,
          border: Border.all(color: borderColor, width: spec.borderWidth),
          borderRadius: radius,
        ),
        // CSS `border-box` with `padding: 0`: the content starts right after
        // the border.
        child: Padding(
          padding: EdgeInsets.all(spec.borderWidth),
          // `.root`'s `color`, `success.on`, which the icon inherits as
          // `currentColor`; the icon's size is the indicator's.
          child: IconTheme.merge(
            data: IconThemeData(color: colors.successOn, size: spec.icon),
            child: Center(
              key: DsCheckbox.contentKey,
              // `Checkbox.Indicator` is mounted only while checked or
              // indeterminate. The icon is decorative: the box's state is
              // announced, not the icon.
              child: filled
                  ? ExcludeSemantics(
                      child: SizedBox.square(
                        dimension: spec.icon,
                        child: Icon(
                          indeterminate ? Icons.remove : Icons.check,
                          key: DsCheckbox.indicatorKey,
                        ),
                      ),
                    )
                  : null,
            ),
          ),
        ),
      ),
    );

    // `.root:focus-visible`: a stroke outside the edge with no gap
    // (outline-offset 0), following the radius. The box is always there, so
    // showing the ring never rebuilds the checkbox.
    result = DecoratedBox(
      key: DsCheckbox.focusRingKey,
      position: DecorationPosition.foreground,
      decoration: enabled && _focusVisible
          ? ShapeDecoration(
              shape: RoundedRectangleBorder(
                borderRadius: radius,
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

    // The box is the control: one focus stop, toggled by a tap or by Space
    // and Enter (the app's default shortcuts, `ActivateIntent`).
    result = FocusableActionDetector(
      enabled: enabled,
      onShowFocusHighlight: _onShowFocusHighlight,
      actions: <Type, Action<Intent>>{
        ActivateIntent: CallbackAction<ActivateIntent>(
          onInvoke: (_) => _toggle(),
        ),
        ButtonActivateIntent: CallbackAction<ButtonActivateIntent>(
          onInvoke: (_) => _toggle(),
        ),
      },
      child: MouseRegion(
        onEnter: (_) => _setHovered(true),
        onExit: (_) => _setHovered(false),
        child: GestureDetector(
          behavior: HitTestBehavior.opaque,
          onTap: enabled ? _toggle : null,
          child: result,
        ),
      ),
    );

    // A checkbox with its checked state, `mixed` while indeterminate, as Base
    // UI sets `aria-checked`.
    result = MergeSemantics(
      child: Semantics(
        checked: checked,
        mixed: indeterminate,
        enabled: enabled,
        onTap: enabled ? _toggle : null,
        child: result,
      ),
    );

    // `.root[data-disabled]`: only the box; the label is the app's.
    if (!enabled) result = Opacity(opacity: DsOpacity.o40, child: result);
    return result;
  }
}
