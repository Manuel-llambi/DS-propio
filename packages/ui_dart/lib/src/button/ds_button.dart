// Hand-written. Mirrors `Button` of the React library (packages/react/src/button): the same own
// props, `variant` and `size`, with the same values and defaults as Button.props.json (ADR 0015,
// rule 2), and every value from the cells of Button.style.json, read as tokens (rule 4).
// The behaviour is Material's TextButton (rule 3). Tests generated from Button.style.json check
// each cell: test/button/, and the manifest beside this file says which cells are implemented.

import 'package:ds_tokens/ds_tokens.dart';
import 'package:material_ui/material_ui.dart';

/// The look of the button: Button.props.json `variant`.
enum DsButtonVariant { primary, secondary, outline, ghost, danger }

/// The height, padding, gap, label size and icon size: Button.props.json `size`.
enum DsButtonSize { sm, md, lg }

/// A button styled from the design tokens.
///
/// [onPressed] null disables it, the equivalent of Base UI's `data-disabled`.
/// [icon] is the leading icon slot (`> svg` in the CSS Module); it is sized
/// by [size] and coloured like the label.
class DsButton extends StatefulWidget {
  const DsButton({
    super.key,
    required this.onPressed,
    required this.child,
    this.variant = DsButtonVariant.primary,
    this.size = DsButtonSize.md,
    this.icon,
  });

  /// Called when the button is activated; null disables the button.
  final VoidCallback? onPressed;

  /// The label, usually a [Text].
  final Widget child;

  /// Defaults to [DsButtonVariant.primary], as in Button.props.json.
  final DsButtonVariant variant;

  /// Defaults to [DsButtonSize.md], as in Button.props.json.
  final DsButtonSize size;

  /// An optional leading icon, before the label.
  final Widget? icon;

  /// The box that draws the focus ring; tests read the ring through it.
  @visibleForTesting
  static const Key focusRingKey = ValueKey<String>('DsButton.focusRing');

  @override
  State<DsButton> createState() => _DsButtonState();
}

/// The measures of one size: Button.style.json, the `root` cells with a `size`
/// and the `icon` slot cells.
typedef _SizeSpec = ({
  double height,
  double paddingX,
  double gap,
  double fontSize,
  double lineHeight,
  double iconSize,
});

_SizeSpec _sizeSpec(DsButtonSize size) => switch (size) {
  DsButtonSize.sm => (
    height: DsSize.s32,
    paddingX: DsSpacing.s12,
    gap: DsSpacing.s6,
    fontSize: DsFontSize.f14,
    lineHeight: DsLineHeight.l20,
    iconSize: DsSize.s16,
  ),
  DsButtonSize.md => (
    height: DsSize.s36,
    paddingX: DsSpacing.s16,
    gap: DsSpacing.s8,
    fontSize: DsFontSize.f14,
    lineHeight: DsLineHeight.l20,
    iconSize: DsSize.s16,
  ),
  DsButtonSize.lg => (
    height: DsSize.s44,
    paddingX: DsSpacing.s20,
    gap: DsSpacing.s8,
    fontSize: DsFontSize.f16,
    lineHeight: DsLineHeight.l24,
    iconSize: DsSize.s20,
  ),
};

/// The colours of one variant: Button.style.json, the `root` cells with a
/// `variant`, at rest, on hover and when pressed (`:active`).
typedef _VariantSpec = ({
  Color background,
  Color hover,
  Color pressed,
  Color foreground,
  BorderSide border,
});

_VariantSpec _variantSpec(DsButtonVariant variant, DsColors c) =>
    switch (variant) {
      DsButtonVariant.primary => (
        background: c.brandDefault,
        hover: c.brandHover,
        pressed: c.brandActive,
        foreground: c.brandOn,
        border: BorderSide.none,
      ),
      // There is no `color.brand.subtle-active`: pressed uses the hover fill.
      DsButtonVariant.secondary => (
        background: c.brandSubtle,
        hover: c.brandSubtleHover,
        pressed: c.brandSubtleHover,
        foreground: c.textDefault,
        border: BorderSide.none,
      ),
      DsButtonVariant.outline => (
        background: c.bgDefault,
        hover: c.bgSubtle,
        pressed: c.bgMuted,
        foreground: c.textDefault,
        border: BorderSide(color: c.borderDefault, width: DsBorderWidth.b1),
      ),
      // `transparent` is a CSS keyword in the contract, not a token.
      DsButtonVariant.ghost => (
        background: Colors.transparent,
        hover: c.bgSubtle,
        pressed: c.bgMuted,
        foreground: c.textDefault,
        border: BorderSide.none,
      ),
      // There is no `color.danger.active`: pressed uses the hover fill.
      DsButtonVariant.danger => (
        background: c.dangerDefault,
        hover: c.dangerHover,
        pressed: c.dangerHover,
        foreground: c.dangerOn,
        border: BorderSide.none,
      ),
    };

class _DsButtonState extends State<DsButton> {
  bool _focused = false;

  @override
  void initState() {
    super.initState();
    FocusManager.instance.addHighlightModeListener(_onHighlightMode);
  }

  @override
  void dispose() {
    FocusManager.instance.removeHighlightModeListener(_onHighlightMode);
    super.dispose();
  }

  void _onHighlightMode(FocusHighlightMode mode) {
    if (mounted && _focused) setState(() {});
  }

  void _onFocusChange(bool focused) {
    if (mounted) setState(() => _focused = focused);
  }

  /// `:focus-visible`: focused, and focus is being shown, which Flutter does
  /// when the keyboard last moved it.
  bool get _focusVisible =>
      _focused &&
      FocusManager.instance.highlightMode == FocusHighlightMode.traditional;

  @override
  Widget build(BuildContext context) {
    final DsColors colors =
        Theme.of(context).extension<DsColors>() ?? DsColors.fallback;
    final _SizeSpec size = _sizeSpec(widget.size);
    final _VariantSpec variant = _variantSpec(widget.variant, colors);
    final bool enabled = widget.onPressed != null;
    final BorderSide border = variant.border;

    // The CSS box is `border-box` and the border is drawn inside the edge: the
    // height stays at the size token and the content starts after the border,
    // so the border width is added to the padding on every side.
    final EdgeInsets padding = EdgeInsets.symmetric(
      horizontal: size.paddingX + border.width,
      vertical: border.width,
    );
    final OutlinedBorder shape = RoundedRectangleBorder(
      borderRadius: BorderRadius.circular(DsRadius.full),
    );

    final ButtonStyle style = ButtonStyle(
      // `:active` wins over `:hover` (later rule, same specificity), and
      // neither applies when disabled (`:not([data-disabled])`). Hover is
      // pointer-only: Flutter reports it for a mouse, never for touch.
      backgroundColor: WidgetStateProperty.resolveWith((states) {
        if (states.contains(WidgetState.disabled)) return variant.background;
        if (states.contains(WidgetState.pressed)) return variant.pressed;
        if (states.contains(WidgetState.hovered)) return variant.hover;
        return variant.background;
      }),
      foregroundColor: WidgetStatePropertyAll(variant.foreground),
      iconColor: WidgetStatePropertyAll(variant.foreground),
      iconSize: WidgetStatePropertyAll(size.iconSize),
      // The contract has no overlay, splash, shadow or transition.
      overlayColor: const WidgetStatePropertyAll(Colors.transparent),
      shadowColor: const WidgetStatePropertyAll(Colors.transparent),
      surfaceTintColor: const WidgetStatePropertyAll(Colors.transparent),
      elevation: const WidgetStatePropertyAll(0),
      splashFactory: NoSplash.splashFactory,
      animationDuration: Duration.zero,
      textStyle: WidgetStatePropertyAll(
        TextStyle(
          fontFamily: DsFontFamily.sans,
          fontWeight: DsFontWeight.f700,
          fontSize: size.fontSize,
          // CSS line-height in pixels, with the leading split above and below.
          height: size.lineHeight / size.fontSize,
          leadingDistribution: TextLeadingDistribution.even,
        ),
      ),
      padding: WidgetStatePropertyAll(padding),
      // The height is the size token on every platform: no tap-target padding
      // and no visual-density adjustment, which the CSS does not have.
      minimumSize: WidgetStatePropertyAll(Size(0, size.height)),
      maximumSize: WidgetStatePropertyAll(Size(double.infinity, size.height)),
      tapTargetSize: MaterialTapTargetSize.shrinkWrap,
      visualDensity: VisualDensity.standard,
      shape: WidgetStatePropertyAll(shape),
      side: WidgetStatePropertyAll(border),
    );

    final Widget? icon = widget.icon;
    Widget result = TextButton(
      onPressed: widget.onPressed,
      onFocusChange: _onFocusChange,
      style: style,
      child: Row(
        mainAxisSize: MainAxisSize.min,
        spacing: size.gap,
        children: <Widget>[
          if (icon != null)
            SizedBox.square(dimension: size.iconSize, child: icon),
          // `white-space: nowrap` in the CSS Module.
          DefaultTextStyle.merge(
            softWrap: false,
            maxLines: 1,
            child: widget.child,
          ),
        ],
      ),
    );

    // `:focus-visible`: a stroke outside the edge, with no gap (outline-offset
    // 0), following the radius. The box is always there, so showing the ring
    // never rebuilds the button below it.
    result = DecoratedBox(
      key: DsButton.focusRingKey,
      position: DecorationPosition.foreground,
      decoration: enabled && _focusVisible
          ? ShapeDecoration(
              shape: shape.copyWith(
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

    if (!enabled) result = Opacity(opacity: DsOpacity.o40, child: result);
    return result;
  }
}
