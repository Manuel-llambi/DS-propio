// Hand-written. How the generated style tests (ds_meter_style_generated_test.dart)
// put a DsMeter in a configuration and read what it rendered. The generator
// owns WHICH value each cell expects; this file owns HOW a CSS property is
// observed in the widget tree. A property it cannot observe throws, so a cell
// is never passed by an assertion that reads nothing.

import 'package:ds_tokens/ds_tokens.dart';
import 'package:ds_ui/ds_ui.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';

class DsMeterStyleHarness {
  DsMeterStyleHarness._(this._tester);

  final WidgetTester _tester;

  /// Pumps a meter with every part: a label, the value and the track, filled
  /// to a share that leaves the indicator visible. The meter has no state, so
  /// any state in [states] throws.
  static Future<DsMeterStyleHarness> pump(
    WidgetTester tester, {
    required DsColors colors,
    Set<String> states = const <String>{},
  }) async {
    if (states.isNotEmpty) {
      throw ArgumentError('The harness cannot drive state(s) $states');
    }
    await tester.pumpWidget(const SizedBox());
    await tester.pumpWidget(
      MaterialApp(
        theme: ThemeData(extensions: <ThemeExtension<dynamic>>[colors]),
        home: Scaffold(
          body: Center(
            child: SizedBox(
              width: 320,
              child: DsMeter(
                value: 68,
                label: const Text('Storage'),
                showValue: true,
              ),
            ),
          ),
        ),
      ),
    );
    return DsMeterStyleHarness._(tester);
  }

  /// Nothing to release: no state uses a pointer.
  Future<void> dispose() async {}

  Finder get _label => find.byKey(DsMeter.labelKey);

  Finder get _value => find.byKey(DsMeter.valueKey);

  Finder get _track => find.byKey(DsMeter.trackKey);

  Finder get _indicator => find.byKey(DsMeter.indicatorKey);

  BoxDecoration _decoration(Finder of) {
    final Decoration decoration = _tester.widget<DecoratedBox>(of).decoration;
    if (decoration is! BoxDecoration) {
      throw StateError('Expected a BoxDecoration, got $decoration');
    }
    if (decoration.border != null) {
      throw StateError('The meter draws no border, got ${decoration.border}');
    }
    return decoration;
  }

  double _radius(Finder of) {
    final BorderRadius r = _decoration(of).borderRadius!
        .resolve(TextDirection.ltr);
    final List<double> corners = <double>[
      r.topLeft.x,
      r.topLeft.y,
      r.topRight.x,
      r.topRight.y,
      r.bottomLeft.x,
      r.bottomLeft.y,
      r.bottomRight.x,
      r.bottomRight.y,
    ];
    if (corners.any((c) => (c - corners.first).abs() > 1e-9)) {
      throw StateError(
        'borderRadius is not the same on every corner: $corners',
      );
    }
    return corners.first;
  }

  TextStyle _richTextStyle(Finder of) => _tester
      .widget<RichText>(
        find.descendant(of: of, matching: find.byType(RichText)),
      )
      .text
      .style!;

  /// The value the widget rendered for a CSS [property] of a [part]; `root`
  /// is the grid.
  Object? read(String property, {String part = 'root', String? slot}) {
    if (slot != null) {
      throw UnsupportedError('The meter has no slot $slot');
    }
    switch (part) {
      case 'root':
        switch (property) {
          case 'fontFamily':
            // Set on the root and inherited by both texts, as in CSS.
            final String? label = _richTextStyle(_label).fontFamily;
            final String? value = _richTextStyle(_value).fontFamily;
            if (label != value) {
              throw StateError('The texts differ in font: $label, $value');
            }
            return label;
          case 'rowGap':
            // The space between the row of the label and the track.
            return _tester.getRect(_track).top - _tester.getRect(_label).bottom;
        }
      case 'label':
        return _readText(_label, property, part);
      case 'value':
        return _readText(_value, property, part);
      case 'track':
        switch (property) {
          case 'backgroundColor':
            return _decoration(_track).color;
          case 'borderRadius':
            return _radius(_track);
          case 'height':
            return _tester.getSize(_track).height;
        }
      case 'indicator':
        switch (property) {
          case 'backgroundColor':
            return _decoration(_indicator).color;
          case 'borderRadius':
            return _radius(_indicator);
        }
    }
    throw UnsupportedError('The harness cannot observe $property of $part');
  }

  Object? _readText(Finder text, String property, String part) {
    final TextStyle style = _richTextStyle(text);
    switch (property) {
      case 'color':
        return style.color;
      case 'fontSize':
        return style.fontSize;
      case 'fontWeight':
        return style.fontWeight;
      case 'lineHeight':
        // One line of text: its laid-out height is the line height.
        return _tester.getSize(text).height;
    }
    throw UnsupportedError('The harness cannot observe $property of $part');
  }
}

/// Doubles are compared with a tolerance, everything else by equality.
Matcher styleValue(Object expected) =>
    expected is double ? moreOrLessEquals(expected) : equals(expected);
