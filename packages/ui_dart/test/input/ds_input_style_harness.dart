// Hand-written. How the generated style tests (ds_input_style_generated_test.dart)
// put a DsInput in a state and read what it rendered. The generator owns WHICH
// value each cell expects; this file owns HOW a CSS property is observed in the
// widget tree. A property it cannot observe throws, so a cell is never passed
// by an assertion that reads nothing.

import 'package:ds_tokens/ds_tokens.dart';
import 'package:ds_ui/ds_ui.dart';
import 'package:flutter/gestures.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';

const Key _iconKey = ValueKey<String>('icon');
const String _hint = 'Placeholder';

class DsInputStyleHarness {
  DsInputStyleHarness._(this._tester, this._gesture);

  final WidgetTester _tester;
  final TestGesture? _gesture;

  /// Pumps an empty input with a leading icon and a placeholder, then drives
  /// [states], named as in the contract: `hover`, `focus-visible`, `invalid`,
  /// `disabled`.
  static Future<DsInputStyleHarness> pump(
    WidgetTester tester, {
    required DsColors colors,
    Set<String> states = const <String>{},
  }) async {
    const known = {'hover', 'focus-visible', 'invalid', 'disabled'};
    final unknown = states.difference(known);
    if (unknown.isNotEmpty) {
      throw ArgumentError('The harness cannot drive state(s) $unknown');
    }
    // A fresh tree, so no focus or hover carries over from a previous
    // configuration.
    await tester.pumpWidget(const SizedBox());
    await tester.pumpWidget(
      MaterialApp(
        theme: ThemeData(extensions: <ThemeExtension<dynamic>>[colors]),
        home: Scaffold(
          body: Center(
            child: SizedBox(
              width: 240,
              child: DsInput(
                hintText: _hint,
                leadingIcon: const Icon(Icons.search, key: _iconKey),
                enabled: !states.contains('disabled'),
                invalid: states.contains('invalid'),
              ),
            ),
          ),
        ),
      ),
    );
    TestGesture? gesture;
    if (states.contains('focus-visible')) {
      await tester.sendKeyEvent(LogicalKeyboardKey.tab);
    }
    if (states.contains('hover')) {
      final Offset center = tester.getCenter(find.byType(DsInput));
      gesture = await tester.createGesture(kind: PointerDeviceKind.mouse);
      await gesture.addPointer(location: center);
      await gesture.moveTo(center);
    }
    await tester.pump();
    return DsInputStyleHarness._(tester, gesture);
  }

  /// Removes the pointer, if a state used one.
  Future<void> dispose() async {
    final TestGesture? gesture = _gesture;
    if (gesture == null) return;
    await gesture.removePointer();
    await _tester.pump();
  }

  Finder get _input => find.byType(DsInput);

  Finder get _box => find.byKey(DsInput.boxKey);

  BoxDecoration get _boxDecoration {
    final Decoration decoration = _tester.widget<DecoratedBox>(_box).decoration;
    if (decoration is! BoxDecoration) {
      throw StateError('Expected a BoxDecoration, got $decoration');
    }
    return decoration;
  }

  BorderSide get _border {
    final BoxBorder? border = _boxDecoration.border;
    if (border is! Border || !border.isUniform) {
      throw StateError('Expected a uniform Border, got $border');
    }
    return border.top;
  }

  /// The ring drawn inside the border, or null when none is drawn.
  BorderSide? get _ring {
    final Decoration decoration = _tester
        .widget<DecoratedBox>(find.byKey(DsInput.focusRingKey))
        .decoration;
    if (decoration is! ShapeDecoration) return null;
    final ShapeBorder shape = decoration.shape;
    return shape is OutlinedBorder ? shape.side : null;
  }

  /// The field's own border, which Material also uses when focused unless a
  /// focused border is given. Null would mean Material's default underline.
  InputBorder get _fieldBorder {
    final InputDecoration d = _fieldDecoration;
    final InputBorder? border = d.focusedBorder ?? d.border;
    if (border == null) throw StateError('The field draws a default border');
    return border;
  }

  InputDecoration get _fieldDecoration => _tester
      .widget<InputDecorator>(
        find.descendant(of: _input, matching: find.byType(InputDecorator)),
      )
      .decoration;

  Finder get _editable =>
      find.descendant(of: _input, matching: find.byType(EditableText));

  TextStyle get _valueStyle => _tester.widget<EditableText>(_editable).style;

  TextStyle _richTextStyle(Finder of) => _tester
      .widget<RichText>(
        find.descendant(of: of, matching: find.byType(RichText)),
      )
      .text
      .style!;

  double _uniform(String what, List<double> sides) {
    if (sides.any((s) => (s - sides.first).abs() > 1e-9)) {
      throw StateError('$what is not the same on every side: $sides');
    }
    return sides.first;
  }

  /// The space between the box's border and the row that holds the icon and
  /// the field: the box's padding (CSS `border-box`).
  EdgeInsets get _padding {
    final Rect box = _tester.getRect(_box);
    final Rect row = _tester.getRect(
      find.descendant(of: _box, matching: find.byType(Row)).first,
    );
    final double border = _border.width;
    return EdgeInsets.fromLTRB(
      row.left - box.left - border,
      row.top - box.top - border,
      box.right - row.right - border,
      box.bottom - row.bottom - border,
    );
  }

  /// The value the widget rendered for a CSS [property] of a [part], or of one
  /// of its slots; `root` is the box.
  Object? read(String property, {String part = 'root', String? slot}) {
    switch ((part, slot)) {
      case ('root', null):
        return _readRoot(property);
      case ('input', null):
        return _readInput(property);
      case ('input', 'placeholder'):
        if (property == 'color') {
          return _richTextStyle(find.text(_hint)).color;
        }
      case ('icon', null):
        if (property == 'color') {
          return _richTextStyle(find.byKey(_iconKey)).color;
        }
      case ('icon', 'icon'):
        final Size icon = _tester.getSize(find.byKey(_iconKey));
        switch (property) {
          case 'width':
            return icon.width;
          case 'height':
            return icon.height;
        }
    }
    throw UnsupportedError(
      'The harness cannot observe $property of $part${slot == null ? '' : '>$slot'}',
    );
  }

  Object? _readRoot(String property) {
    switch (property) {
      case 'backgroundColor':
        return _boxDecoration.color;
      case 'borderColor':
        return _border.color;
      case 'borderWidth':
        return _border.width;
      case 'borderStyle':
        return _border.style;
      case 'borderRadius':
        final BorderRadius r = _boxDecoration.borderRadius!.resolve(
          TextDirection.ltr,
        );
        return _uniform('borderRadius', <double>[
          r.topLeft.x,
          r.topLeft.y,
          r.topRight.x,
          r.topRight.y,
          r.bottomLeft.x,
          r.bottomLeft.y,
          r.bottomRight.x,
          r.bottomRight.y,
        ]);
      case 'height':
        return _tester.getSize(_box).height;
      case 'gap':
        return _tester.getRect(find.byType(TextField)).left -
            _tester.getRect(find.byKey(_iconKey)).right;
      case 'paddingTop':
        return _padding.top;
      case 'paddingRight':
        return _padding.right;
      case 'paddingBottom':
        return _padding.bottom;
      case 'paddingLeft':
        return _padding.left;
      case 'opacity':
        final Finder opacity = find.descendant(
          of: _input,
          matching: find.byType(Opacity),
        );
        if (opacity.evaluate().isEmpty) return 1.0;
        return _tester.widget<Opacity>(opacity.first).opacity;
      case 'boxShadow.shape':
        final BorderSide? ring = _ring;
        if (ring == null) return null;
        if (ring.strokeAlign != BorderSide.strokeAlignInside) {
          throw StateError('Only a ring inside its box is an inset ring');
        }
        // The ring's box sits just inside the border, as an inset shadow
        // sits inside the padding box.
        final Rect box = _tester.getRect(_box);
        final Rect inner = _tester.getRect(find.byKey(DsInput.focusRingKey));
        final double inset = _uniform('the ring inset', <double>[
          inner.left - box.left,
          inner.top - box.top,
          box.right - inner.right,
          box.bottom - inner.bottom,
        ]);
        return (inset - _border.width).abs() < 1e-9 ? 'inset-ring' : null;
      case 'boxShadow.width':
        return _ring?.width;
      case 'boxShadow.color':
        return _ring?.color;
    }
    throw UnsupportedError('The harness cannot observe $property of root');
  }

  Object? _readInput(String property) {
    switch (property) {
      case 'backgroundColor':
        // An unfilled decorator paints no background.
        final InputDecoration d = _fieldDecoration;
        return d.filled == true ? d.fillColor : const Color(0x00000000);
      case 'borderWidth':
        return _fieldBorder.borderSide.width;
      case 'outlineStyle':
        // The browser's focus outline is Material's focused border.
        return _fieldBorder.borderSide.style;
      case 'padding':
        final Rect field = _tester.getRect(
          find.descendant(of: _input, matching: find.byType(InputDecorator)),
        );
        final Rect value = _tester.getRect(_editable);
        return _uniform('padding', <double>[
          value.left - field.left,
          value.top - field.top,
          field.right - value.right,
          field.bottom - value.bottom,
        ]);
      case 'color':
        return _valueStyle.color;
      case 'fontFamily':
        return _valueStyle.fontFamily;
      case 'fontSize':
        return _valueStyle.fontSize;
      case 'fontWeight':
        return _valueStyle.fontWeight;
      case 'lineHeight':
        // One line of value: its laid-out height is the line height.
        return _tester.getSize(_editable).height;
    }
    throw UnsupportedError('The harness cannot observe $property of input');
  }
}

/// Doubles are compared with a tolerance, everything else by equality.
Matcher styleValue(Object expected) =>
    expected is double ? moreOrLessEquals(expected) : equals(expected);
