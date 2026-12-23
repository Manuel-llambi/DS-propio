// Hand-written. How the generated style tests
// (ds_checkbox_style_generated_test.dart) put a DsCheckbox in a state and read
// what it rendered. The generator owns WHICH value each cell expects; this
// file owns HOW a CSS property is observed in the widget tree. A property it
// cannot observe throws, so a cell is never passed by an assertion that reads
// nothing.

import 'package:ds_tokens/ds_tokens.dart';
import 'package:ds_ui/ds_ui.dart';
import 'package:flutter/gestures.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';

const Key _checkboxKey = ValueKey<String>('checkbox');
const Key _checkedCheckboxKey = ValueKey<String>('checkedCheckbox');

class DsCheckboxStyleHarness {
  DsCheckboxStyleHarness._(this._tester, this._gesture, {required bool filled})
    : _filled = filled;

  final WidgetTester _tester;
  final TestGesture? _gesture;
  final bool _filled;

  /// Pumps a checkbox of [size], then drives [states], named as in the
  /// contract: `checked`, `unchecked`, `indeterminate`, `hover`,
  /// `focus-visible`, `disabled`.
  ///
  /// `checked` sets the value; `unchecked`, or neither, leaves it false.
  /// `indeterminate` sets the widget's `indeterminate`, which wins over the
  /// value, as in Base UI, where an indeterminate box is neither
  /// `data-checked` nor `data-unchecked`.
  ///
  /// The icon (`.indicator`) is mounted only while the box is checked or
  /// indeterminate, as Base UI mounts `Checkbox.Indicator`; its cells hold
  /// whenever it exists. So a checked, disabled checkbox of the same size is
  /// pumped below the one under test, and the icon is read from it when the
  /// one under test draws none. Being disabled, it is never a focus stop and
  /// never hovered, and its opacity is on the box, not on the icon.
  static Future<DsCheckboxStyleHarness> pump(
    WidgetTester tester, {
    required DsColors colors,
    required DsCheckboxSize size,
    Set<String> states = const <String>{},
  }) async {
    const known = {
      'checked',
      'unchecked',
      'indeterminate',
      'hover',
      'focus-visible',
      'disabled',
    };
    final unknown = states.difference(known);
    if (unknown.isNotEmpty) {
      throw ArgumentError('The harness cannot drive state(s) $unknown');
    }
    if (states.contains('checked') && states.contains('unchecked')) {
      throw ArgumentError('A box cannot be checked and unchecked at once');
    }
    final bool checked = states.contains('checked');
    final bool indeterminate = states.contains('indeterminate');
    // A fresh tree, so no focus or hover carries over from a previous
    // configuration.
    await tester.pumpWidget(const SizedBox());
    await tester.pumpWidget(
      MaterialApp(
        theme: ThemeData(extensions: <ThemeExtension<dynamic>>[colors]),
        home: Scaffold(
          body: Center(
            child: Column(
              mainAxisSize: MainAxisSize.min,
              spacing: 16,
              children: <Widget>[
                DsCheckbox(
                  key: _checkboxKey,
                  value: checked,
                  indeterminate: indeterminate,
                  size: size,
                  onChanged: states.contains('disabled') ? null : (_) {},
                ),
                DsCheckbox(
                  key: _checkedCheckboxKey,
                  value: true,
                  size: size,
                  onChanged: null,
                ),
              ],
            ),
          ),
        ),
      ),
    );
    TestGesture? gesture;
    if (states.contains('focus-visible')) {
      // Keyboard focus: a key event also switches Flutter to showing focus.
      await tester.sendKeyEvent(LogicalKeyboardKey.tab);
    }
    if (states.contains('hover')) {
      final Offset center = tester.getCenter(find.byKey(_checkboxKey));
      gesture = await tester.createGesture(kind: PointerDeviceKind.mouse);
      await gesture.addPointer(location: center);
      await gesture.moveTo(center);
    }
    // The hover and focus callbacks run after a frame and rebuild the widget,
    // which needs one more.
    await tester.pump();
    await tester.pump();
    return DsCheckboxStyleHarness._(
      tester,
      gesture,
      filled: checked || indeterminate,
    );
  }

  /// Removes the mouse, if hover used one.
  Future<void> dispose() async {
    final TestGesture? gesture = _gesture;
    if (gesture == null) return;
    await gesture.removePointer();
    await _tester.pump();
  }

  Finder get _checkbox => find.byKey(_checkboxKey);

  Finder _in(Finder checkbox, Key key) =>
      find.descendant(of: checkbox, matching: find.byKey(key));

  Finder get _box => _in(_checkbox, DsCheckbox.boxKey);

  /// The checkbox whose icon is read: the one under test when it draws one,
  /// otherwise the checked checkbox below it.
  Finder get _indicator => _in(
    _filled ? _checkbox : find.byKey(_checkedCheckboxKey),
    DsCheckbox.indicatorKey,
  );

  BoxDecoration get _boxDecoration {
    final Decoration decoration = _tester
        .widget<DecoratedBox>(
          find.descendant(of: _box, matching: find.byType(DecoratedBox)).first,
        )
        .decoration;
    if (decoration is! BoxDecoration) {
      throw StateError('Expected a BoxDecoration, got $decoration');
    }
    return decoration;
  }

  BorderSide get _side {
    final BoxBorder? border = _boxDecoration.border;
    if (border is! Border || !border.isUniform) {
      throw StateError('Expected a uniform Border, got $border');
    }
    return border.top;
  }

  double _uniform(String what, List<double> sides) {
    if (sides.any((s) => (s - sides.first).abs() > 1e-9)) {
      throw StateError('$what is not the same on every side: $sides');
    }
    return sides.first;
  }

  double get _radius {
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
  }

  /// The focus ring, or null when none is drawn.
  BorderSide? get _ring {
    final Decoration decoration = _tester
        .widget<DecoratedBox>(_in(_checkbox, DsCheckbox.focusRingKey))
        .decoration;
    if (decoration is! ShapeDecoration) return null;
    final ShapeBorder shape = decoration.shape;
    return shape is OutlinedBorder ? shape.side : null;
  }

  /// The value the widget rendered for a CSS [property] of a [part], or of one
  /// of its slots; `root` is the box.
  Object? read(String property, {String part = 'root', String? slot}) {
    switch ((part, slot)) {
      case ('root', null):
        return _readRoot(property);
      case ('indicator', 'icon'):
        final Size icon = _tester.getSize(_indicator);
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
        return _side.color;
      case 'borderWidth':
        return _side.width;
      case 'borderStyle':
        return _side.style;
      case 'borderRadius':
        return _radius;
      case 'color':
        // CSS `color` is inherited by the icon as `currentColor`: the colour
        // the box gives the icons inside it.
        return IconTheme.of(
          _tester.element(_in(_checkbox, DsCheckbox.contentKey)),
        ).color;
      case 'width':
        return _tester.getSize(_box).width;
      case 'height':
        return _tester.getSize(_box).height;
      case 'padding':
        // The area the icon is centred in starts right after the border.
        final Rect box = _tester.getRect(_box);
        final Rect content = _tester.getRect(
          _in(_checkbox, DsCheckbox.contentKey),
        );
        final double border = _side.width;
        return _uniform('padding', <double>[
          content.left - box.left - border,
          content.top - box.top - border,
          box.right - content.right - border,
          box.bottom - content.bottom - border,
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
        // Drawn outside the box that wraps the checkbox: the gap between the
        // box's edge and the ring is the gap between the two boxes.
        final Rect ringBox = _tester.getRect(
          _in(_checkbox, DsCheckbox.focusRingKey),
        );
        final Rect box = _tester.getRect(_box);
        return _uniform('outlineOffset', <double>[
          box.left - ringBox.left,
          box.top - ringBox.top,
          ringBox.right - box.right,
          ringBox.bottom - box.bottom,
        ]);
      case 'opacity':
        final Finder opacity = find.descendant(
          of: _checkbox,
          matching: find.byType(Opacity),
          matchRoot: true,
        );
        if (opacity.evaluate().isEmpty) return 1.0;
        return _tester.widget<Opacity>(opacity.first).opacity;
    }
    throw UnsupportedError('The harness cannot observe $property of root');
  }
}

/// Doubles are compared with a tolerance, everything else by equality.
Matcher styleValue(Object expected) =>
    expected is double ? moreOrLessEquals(expected) : equals(expected);
