// Hand-written. Mirrors `TextArea` of the React library
// (packages/react/src/text-area): no prop of its own (ADR 0012, rule 6), and
// every value from the cells of TextArea.style.json, read as tokens (ADR 0015,
// rule 4). The behaviour is Material's TextField (rule 3). Tests generated from
// TextArea.style.json check each cell: test/text_area/, and the manifest beside
// this file says which cells are implemented.

import 'package:ds_tokens/ds_tokens.dart';
import 'package:material_ui/material_ui.dart';

/// A multi-line text field styled from the design tokens.
///
/// One part, `.textarea` in the CSS Module, draws the box, carries the value
/// and the states: focus, [invalid] and disabled. The box fills the width it
/// is given, is `size.80` tall and does not grow with its content: once the
/// text is taller than the box, it scrolls inside it (ADR 0012, rules 8 and
/// 9). The user cannot resize it (rule 7).
class DsTextArea extends StatefulWidget {
  const DsTextArea({
    super.key,
    this.controller,
    this.hintText,
    this.onChanged,
    this.enabled = true,
    this.invalid = false,
    this.maxLength,
  });

  /// Controls the text being edited; one is created when null.
  final TextEditingController? controller;

  /// The placeholder, shown while the value is empty.
  final String? hintText;

  /// Called with the new value each time the user edits it.
  final ValueChanged<String>? onChanged;

  /// False disables the text area, the equivalent of Base UI's
  /// `data-disabled`.
  final bool enabled;

  /// True draws the invalid border, the equivalent of Base UI's
  /// `data-invalid`, which a Field sets on the web.
  final bool invalid;

  /// The most characters the value may hold, the native `maxlength`
  /// attribute that React's `TextArea`, a native `<textarea>`, accepts.
  /// Typing past it is blocked, counting grapheme clusters as Flutter does.
  /// No counter is drawn and no space is kept for one. Null means no limit.
  final int? maxLength;

  /// The box that draws the border and the background; tests read it.
  @visibleForTesting
  static const Key boxKey = ValueKey<String>('DsTextArea.box');

  /// The box that draws the focus ring inside the border; tests read it.
  @visibleForTesting
  static const Key focusRingKey = ValueKey<String>('DsTextArea.focusRing');

  @override
  State<DsTextArea> createState() => _DsTextAreaState();
}

Widget? _noCounter(
  BuildContext context, {
  required int currentLength,
  required int? maxLength,
  required bool isFocused,
}) => null;

class _DsTextAreaState extends State<DsTextArea> {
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
    // never for touch. `:not([data-disabled])`.
    final bool hovered = enabled && _hovered;

    // The cascade of `border-color`: hover (0,3,0) wins over focus and
    // invalid (0,2,0), and focus, the later rule, wins over invalid.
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

    Widget result = Focus(
      canRequestFocus: false,
      skipTraversal: true,
      onFocusChange: _onFocusChange,
      child: TextField(
        controller: widget.controller,
        onChanged: widget.onChanged,
        enabled: enabled,
        maxLength: widget.maxLength,
        // `maxlength` draws nothing on the web: no counter, and no space
        // below the field for one.
        buildCounter: _noCounter,
        keyboardType: TextInputType.multiline,
        // The field fills the box's height and never grows: text taller
        // than the box scrolls inside it (`overflow-y: auto`, rule 8).
        expands: true,
        maxLines: null,
        textAlignVertical: TextAlignVertical.top,
        style: textStyle,
        // The caret is CSS's default, `currentColor`: the value's colour.
        cursorColor: colors.textDefault,
        // The box below draws the border, outline and fill; the field draws
        // none of its own (`outline: none`).
        decoration: InputDecoration.collapsed(
          hintText: widget.hintText,
          hintStyle: textStyle.copyWith(color: colors.textSubtle),
        ),
      ),
    );

    result = Padding(
      padding: const EdgeInsets.symmetric(
        vertical: DsSpacing.s8,
        horizontal: DsSpacing.s12,
      ),
      child: result,
    );

    // The inset ring of `:focus-visible`: a stroke of the border width just
    // inside the border, so the content never moves. Always there, so showing
    // it never rebuilds the field below it.
    result = DecoratedBox(
      key: DsTextArea.focusRingKey,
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
      key: DsTextArea.boxKey,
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

    // `width: 100%` and `min-height: size.80`. Without `rows`, which this
    // widget does not take, the box is that minimum and does not grow
    // (rule 8); a parent that forces a size still wins, as in Flutter.
    result = MouseRegion(
      onEnter: (_) => _onHover(true),
      onExit: (_) => _onHover(false),
      child: SizedBox(
        width: double.infinity,
        height: DsSize.s80,
        child: result,
      ),
    );

    if (!enabled) result = Opacity(opacity: DsOpacity.o40, child: result);
    return result;
  }
}
