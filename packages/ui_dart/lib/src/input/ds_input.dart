// Hand-written. Mirrors `Input` of the React library (packages/react/src/input): the same own prop,
// `leadingIcon` (ADR 0015, rule 2), and every value from the cells of Input.style.json, read as
// tokens (rule 4). The behaviour is Material's TextField (rule 3). Tests generated from
// Input.style.json check each cell: test/input/, and the manifest beside this file says which
// cells are implemented.

import 'package:ds_tokens/ds_tokens.dart';
import 'package:material_ui/material_ui.dart';

/// A single-line text input styled from the design tokens.
///
/// The box (`.root` in the CSS Module) draws the border, the background and
/// the states; the text field inside it (`.input`) carries the value. As in
/// React, the box reads the field's state: focus, [invalid] and disabled.
class DsInput extends StatefulWidget {
  const DsInput({
    super.key,
    this.controller,
    this.hintText,
    this.leadingIcon,
    this.onChanged,
    this.enabled = true,
    this.invalid = false,
    this.maxLength,
  });

  /// Controls the text being edited; one is created when null.
  final TextEditingController? controller;

  /// The placeholder, shown while the value is empty.
  final String? hintText;

  /// An icon drawn before the value, inside the box: React's `leadingIcon`.
  /// It is sized and coloured by the box, and hidden from assistive
  /// technology, as `aria-hidden` hides it on the web.
  final Widget? leadingIcon;

  /// Called with the new value each time the user edits it.
  final ValueChanged<String>? onChanged;

  /// False disables the input, the equivalent of Base UI's `data-disabled`.
  final bool enabled;

  /// True draws the invalid border, the equivalent of Base UI's
  /// `data-invalid`, which a Field sets on the web.
  final bool invalid;

  /// The most characters the value may hold, the native `maxlength`
  /// attribute that React's `Input`, a native `<input>`, accepts. Typing past
  /// it is blocked, counting grapheme clusters as Flutter does. No counter is
  /// drawn and no space is kept for one. Null means no limit.
  final int? maxLength;

  /// The box that draws the border and the background; tests read it.
  @visibleForTesting
  static const Key boxKey = ValueKey<String>('DsInput.box');

  /// The box that draws the focus ring inside the border; tests read it.
  @visibleForTesting
  static const Key focusRingKey = ValueKey<String>('DsInput.focusRing');

  @override
  State<DsInput> createState() => _DsInputState();
}

Widget? _noCounter(
  BuildContext context, {
  required int currentLength,
  required int? maxLength,
  required bool isFocused,
}) => null;

class _DsInputState extends State<DsInput> {
  bool _focused = false;
  bool _hovered = false;

  void _onFocusChange(bool focused) {
    if (mounted) setState(() => _focused = focused);
  }

  void _onHover(bool hovered) {
    if (mounted) setState(() => _hovered = hovered);
  }

  @override
  Widget build(BuildContext context) {
    final DsColors colors =
        Theme.of(context).extension<DsColors>() ?? DsColors.fallback;
    final bool enabled = widget.enabled;
    // `:focus-visible` on a text field: browsers show focus however it
    // arrived, so it is focus itself here, not the keyboard highlight mode.
    final bool focusVisible = enabled && _focused;
    // Pointer-only (`@media (hover: hover)`): Flutter reports it for a mouse,
    // never for touch. `:not(:has(> .input[data-disabled]))`.
    final bool hovered = enabled && _hovered;

    // The cascade of `border-color`: hover (0,4,0) wins over focus and
    // invalid (0,3,0), and focus, the later rule, wins over invalid.
    final Color borderColor = hovered
        ? colors.borderStrong
        : focusVisible
        ? colors.borderFocus
        : widget.invalid
        ? colors.dangerDefault
        : colors.borderDefault;
    final Color background = enabled ? colors.bgDefault : colors.bgMuted;

    final TextStyle textStyle = TextStyle(
      color: colors.textDefault,
      fontFamily: DsFontFamily.sans,
      fontSize: DsFontSize.f14,
      fontWeight: DsFontWeight.f400,
      // CSS line-height in pixels, with the leading split above and below.
      height: DsLineHeight.l20 / DsFontSize.f14,
      leadingDistribution: TextLeadingDistribution.even,
    );

    final Widget? icon = widget.leadingIcon;
    Widget result = Row(
      spacing: DsSpacing.s8,
      children: <Widget>[
        if (icon != null)
          ExcludeSemantics(
            child: IconTheme.merge(
              data: IconThemeData(color: colors.textSubtle, size: DsSize.s16),
              child: SizedBox.square(dimension: DsSize.s16, child: icon),
            ),
          ),
        Expanded(
          child: Focus(
            canRequestFocus: false,
            skipTraversal: true,
            onFocusChange: _onFocusChange,
            child: TextField(
              controller: widget.controller,
              onChanged: widget.onChanged,
              enabled: enabled,
              maxLength: widget.maxLength,
              // `maxlength` draws nothing on the web: no counter, and no
              // space below the field for one.
              buildCounter: _noCounter,
              style: textStyle,
              // The caret is CSS's default, `currentColor`: the value's colour.
              cursorColor: colors.textDefault,
              // The input draws no box of its own: no border, outline,
              // padding or fill (`border: 0`, `outline: none`, `padding: 0`,
              // `background: transparent`).
              decoration: InputDecoration.collapsed(
                hintText: widget.hintText,
                hintStyle: textStyle.copyWith(color: colors.textSubtle),
              ),
            ),
          ),
        ),
      ],
    );

    result = Padding(
      padding: const EdgeInsets.symmetric(horizontal: DsSpacing.s12),
      child: result,
    );

    // The inset ring of `:focus-visible`: a stroke of the border width just
    // inside the border, so the content never moves. Always there, so showing
    // it never rebuilds the field below it.
    result = DecoratedBox(
      key: DsInput.focusRingKey,
      position: DecorationPosition.foreground,
      decoration: focusVisible
          ? ShapeDecoration(
              shape: RoundedRectangleBorder(
                borderRadius: BorderRadius.circular(
                  DsRadius.r12 - DsBorderWidth.b1,
                ),
                side: BorderSide(
                  color: colors.borderFocus,
                  width: DsBorderWidth.b1,
                ),
              ),
            )
          : const BoxDecoration(),
      child: result,
    );

    // The CSS box is `border-box`: the border is drawn inside the height.
    result = DecoratedBox(
      key: DsInput.boxKey,
      decoration: BoxDecoration(
        color: background,
        border: Border.all(color: borderColor, width: DsBorderWidth.b1),
        borderRadius: BorderRadius.circular(DsRadius.r12),
      ),
      child: Padding(
        padding: const EdgeInsets.all(DsBorderWidth.b1),
        child: result,
      ),
    );

    result = MouseRegion(
      onEnter: (_) => _onHover(true),
      onExit: (_) => _onHover(false),
      child: SizedBox(height: DsSize.s36, child: result),
    );

    if (!enabled) result = Opacity(opacity: DsOpacity.o40, child: result);
    return result;
  }
}
