// Hand-written. How the generated style tests (ds_button_style_generated_test.dart)
// put a DsButton in a state and read what it rendered. The generator owns
// WHICH value each cell expects; this file owns HOW a CSS property is observed
// in the widget tree. A property it cannot observe throws, so a cell is never
// passed by an assertion that reads nothing.

import 'package:ds_tokens/ds_tokens.dart';
import 'package:ds_ui/ds_ui.dart';
import 'package:flutter/gestures.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';

const Key _labelKey = ValueKey<String>('label');
const Key _iconKey = ValueKey<String>('icon');

class DsButtonStyleHarness {
  DsButtonStyleHarness._(this._tester, this._gesture, {required bool pressed})
    : _pressed = pressed;

  final WidgetTester _tester;
  final TestGesture? _gesture;
  final bool _pressed;

  /// Pumps a button with a leading icon and a label, then drives [states],
  /// named as in the contract: `hover`, `active`, `focus-visible`, `disabled`.
  static Future<DsButtonStyleHarness> pump(
    WidgetTester tester, {
    required DsColors colors,
    required DsButtonVariant variant,
    required DsButtonSize size,
    Set<String> states = const <String>{},
  }) async {
    const known = {'hover', 'active', 'focus-visible', 'disabled'};
    final unknown = states.difference(known);
    if (unknown.isNotEmpty) {
      throw ArgumentError('The harness cannot drive state(s) $unknown');
    }
    // A fresh tree, so no focus, hover or press carries over from a previous
    // configuration.
    await tester.pumpWidget(const SizedBox());
    await tester.pumpWidget(
      MaterialApp(
        theme: ThemeData(extensions: <ThemeExtension<dynamic>>[colors]),
        home: Scaffold(
          body: Center(
            child: DsButton(
              variant: variant,
              size: size,
              onPressed: states.contains('disabled') ? null : () {},
              icon: const Icon(Icons.add, key: _iconKey),
              child: const Text('Label', key: _labelKey),
            ),
          ),
        ),
      ),
    );
    final Offset center = tester.getCenter(find.byType(DsButton));
    TestGesture? gesture;
    if (states.contains('focus-visible')) {
      // Keyboard focus: a key event also switches Flutter to showing focus.
      await tester.sendKeyEvent(LogicalKeyboardKey.tab);
    }
    if (states.contains('hover')) {
      gesture = await tester.createGesture(kind: PointerDeviceKind.mouse);
      await gesture.addPointer(location: center);
      await gesture.moveTo(center);
    }
    if (states.contains('active')) {
      gesture = await tester.startGesture(center);
    }
    await tester.pump();
    return DsButtonStyleHarness._(
      tester,
      gesture,
      pressed: states.contains('active'),
    );
  }

  /// Releases the pointer, if a state used one.
  Future<void> dispose() async {
    final TestGesture? gesture = _gesture;
    if (gesture == null) return;
    if (_pressed) {
      await gesture.up();
    } else {
      await gesture.removePointer();
    }
    await _tester.pump();
  }

  Finder get _button => find.byType(DsButton);

  Finder get _material =>
      find.descendant(of: _button, matching: find.byType(Material)).first;

  Material get _materialWidget => _tester.widget<Material>(_material);

  RoundedRectangleBorder get _shape {
    final ShapeBorder? shape = _materialWidget.shape;
    if (shape is! RoundedRectangleBorder) {
      throw StateError('Expected a RoundedRectangleBorder, got $shape');
    }
    return shape;
  }

  TextStyle get _labelStyle => _tester
      .widget<RichText>(
        find.descendant(
          of: find.byKey(_labelKey),
          matching: find.byType(RichText),
        ),
      )
      .text
      .style!;

  /// The padding of the button's content box, without the border drawn inside
  /// it (CSS `border-box`).
  EdgeInsets get _padding {
    final Padding widget = _tester.widget<Padding>(
      find.descendant(
        of: _material,
        matching: find.byWidgetPredicate(
          (w) => w is Padding && w.child is Align,
        ),
      ),
    );
    final double border = _shape.side.width;
    final EdgeInsets p = widget.padding.resolve(TextDirection.ltr);
    return EdgeInsets.fromLTRB(
      p.left - border,
      p.top - border,
      p.right - border,
      p.bottom - border,
    );
  }

  /// The focus ring, or null when none is drawn.
  BorderSide? get _ring {
    final Decoration decoration = _tester
        .widget<DecoratedBox>(find.byKey(DsButton.focusRingKey))
        .decoration;
    if (decoration is! ShapeDecoration) return null;
    final ShapeBorder shape = decoration.shape;
    return shape is OutlinedBorder ? shape.side : null;
  }

  double _uniform(String what, List<double> sides) {
    if (sides.any((s) => (s - sides.first).abs() > 1e-9)) {
      throw StateError('$what is not the same on every side: $sides');
    }
    return sides.first;
  }

  /// The value the widget rendered for a CSS [property] of the `root` part, or
  /// of one of its slots.
  Object? read(String property, {String? slot}) {
    if (slot != null) return _readSlot(slot, property);
    switch (property) {
      case 'backgroundColor':
        return _materialWidget.color;
      case 'color':
        return _labelStyle.color;
      case 'borderRadius':
        final BorderRadius r = _shape.borderRadius.resolve(TextDirection.ltr);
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
      case 'borderWidth':
        return _shape.side.width;
      case 'borderColor':
        return _shape.side.color;
      case 'borderStyle':
        return _shape.side.style;
      case 'fontFamily':
        return _labelStyle.fontFamily;
      case 'fontSize':
        return _labelStyle.fontSize;
      case 'fontWeight':
        return _labelStyle.fontWeight;
      case 'lineHeight':
        // One line of label: its laid-out height is the line height.
        return _tester.getSize(find.byKey(_labelKey)).height;
      case 'height':
        return _tester.getSize(_material).height;
      case 'gap':
        return _tester.getRect(find.byKey(_labelKey)).left -
            _tester.getRect(find.byKey(_iconKey)).right;
      case 'paddingTop':
        return _padding.top;
      case 'paddingRight':
        return _padding.right;
      case 'paddingBottom':
        return _padding.bottom;
      case 'paddingLeft':
        return _padding.left;
      case 'margin':
        final Rect outer = _tester.getRect(_button);
        final Rect inner = _tester.getRect(_material);
        return _uniform('margin', <double>[
          inner.left - outer.left,
          inner.top - outer.top,
          outer.right - inner.right,
          outer.bottom - inner.bottom,
        ]);
      case 'outlineColor':
        return _ring?.color;
      case 'outlineWidth':
        return _ring?.width;
      case 'outlineStyle':
        return _ring?.style;
      case 'outlineOffset':
        final BorderSide? ring = _ring;
        if (ring == null) return null;
        if (ring.strokeAlign != BorderSide.strokeAlignOutside) {
          throw StateError('Only a ring outside the edge has an offset here');
        }
        // Drawn outside the box that wraps the button: the gap between the
        // button's edge and the ring is the gap between the two boxes.
        final Rect box = _tester.getRect(find.byKey(DsButton.focusRingKey));
        final Rect inner = _tester.getRect(_material);
        return _uniform('outlineOffset', <double>[
          inner.left - box.left,
          inner.top - box.top,
          box.right - inner.right,
          box.bottom - inner.bottom,
        ]);
      case 'opacity':
        final Finder opacity = find.descendant(
          of: _button,
          matching: find.byType(Opacity),
        );
        if (opacity.evaluate().isEmpty) return 1.0;
        return _tester.widget<Opacity>(opacity.first).opacity;
    }
    throw UnsupportedError('The harness cannot observe $property');
  }

  Object? _readSlot(String slot, String property) {
    if (slot == 'icon') {
      final Size icon = _tester.getSize(find.byKey(_iconKey));
      switch (property) {
        case 'width':
          return icon.width;
        case 'height':
          return icon.height;
      }
    }
    throw UnsupportedError('The harness cannot observe $property of $slot');
  }
}

/// Doubles are compared with a tolerance, everything else by equality.
Matcher styleValue(Object expected) =>
    expected is double ? moreOrLessEquals(expected) : equals(expected);
