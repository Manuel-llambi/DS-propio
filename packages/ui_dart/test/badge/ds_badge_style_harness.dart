// Hand-written. How the generated style tests (ds_badge_style_generated_test.dart)
// put a DsBadge on screen and read what it rendered. The generator owns WHICH
// value each cell expects; this file owns HOW a CSS property is observed in the
// widget tree. A property it cannot observe throws, so a cell is never passed
// by an assertion that reads nothing.

import 'package:ds_tokens/ds_tokens.dart';
import 'package:ds_ui/ds_ui.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';

class DsBadgeStyleHarness {
  DsBadgeStyleHarness._(this._tester);

  final WidgetTester _tester;

  /// Pumps a badge with an icon and a line of text. The icon part exists only
  /// when there is an icon, so the badge always has one: every cell of the
  /// icon, and the gap, can then be read. The badge has no state (ADR 0022,
  /// rule 2), so any state in [states] throws.
  static Future<DsBadgeStyleHarness> pump(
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
        home: const Scaffold(
          body: Center(
            child: DsBadge(icon: Icon(Icons.home), child: Text('Floor 3')),
          ),
        ),
      ),
    );
    return DsBadgeStyleHarness._(tester);
  }

  /// Nothing to release: no state uses a pointer.
  Future<void> dispose() async {}

  Finder get _surface => find.byKey(DsBadge.surfaceKey);

  Finder get _iconPart => find.byKey(DsBadge.iconKey);

  Finder get _label => find.byKey(DsBadge.labelKey);

  /// The icon the consumer passed, inside the icon part.
  Finder get _icon =>
      find.descendant(of: _iconPart, matching: find.byType(Icon));

  BoxDecoration get _decoration {
    final Decoration decoration = _tester
        .widget<DecoratedBox>(_surface)
        .decoration;
    if (decoration is! BoxDecoration) {
      throw StateError('Expected a BoxDecoration, got $decoration');
    }
    if (decoration.border != null) {
      throw StateError('The badge draws no border, got ${decoration.border}');
    }
    return decoration;
  }

  double _uniform(String what, List<double> sides) {
    if (sides.any((s) => (s - sides.first).abs() > 1e-9)) {
      throw StateError('$what is not the same on every side: $sides');
    }
    return sides.first;
  }

  double get _radius {
    final BorderRadius r = _decoration.borderRadius!.resolve(TextDirection.ltr);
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

  TextStyle _richTextStyle(Finder of) => _tester
      .widget<RichText>(
        find.descendant(of: of, matching: find.byType(RichText)),
      )
      .text
      .style!;

  /// The space between the pill's edge and the row that holds the icon and
  /// the text: the padding (CSS `border-box`, with no border).
  EdgeInsets get _padding {
    final Rect pill = _tester.getRect(_surface);
    final Rect row = _tester.getRect(
      find.descendant(of: _surface, matching: find.byType(Row)).first,
    );
    return EdgeInsets.fromLTRB(
      row.left - pill.left,
      row.top - pill.top,
      pill.right - row.right,
      pill.bottom - row.bottom,
    );
  }

  /// The value the widget rendered for a CSS [property] of a [part], or of one
  /// of its slots; `root` is the pill.
  Object? read(String property, {String part = 'root', String? slot}) {
    switch ((part, slot)) {
      case ('root', null):
        return _readRoot(property);
      case ('icon', null):
        if (property == 'color') return _richTextStyle(_icon).color;
      case ('icon', 'icon'):
        final Size icon = _tester.getSize(_icon);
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
        return _decoration.color;
      case 'borderRadius':
        return _radius;
      case 'color':
        return _richTextStyle(_label).color;
      case 'fontFamily':
        return _richTextStyle(_label).fontFamily;
      case 'fontSize':
        return _richTextStyle(_label).fontSize;
      case 'fontWeight':
        return _richTextStyle(_label).fontWeight;
      case 'lineHeight':
        // One line of text: its laid-out height is the line height.
        return _tester.getSize(_label).height;
      case 'gap':
        return _tester.getRect(_label).left - _tester.getRect(_iconPart).right;
      case 'paddingTop':
        return _padding.top;
      case 'paddingRight':
        return _padding.right;
      case 'paddingBottom':
        return _padding.bottom;
      case 'paddingLeft':
        return _padding.left;
    }
    throw UnsupportedError('The harness cannot observe $property of root');
  }
}

/// Doubles are compared with a tolerance, everything else by equality.
Matcher styleValue(Object expected) =>
    expected is double ? moreOrLessEquals(expected) : equals(expected);
