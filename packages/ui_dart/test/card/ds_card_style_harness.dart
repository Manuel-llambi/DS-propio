// Hand-written. How the generated style tests (ds_card_style_generated_test.dart)
// put a DsCard in a configuration and read what it rendered. The generator
// owns WHICH value each cell expects; this file owns HOW a CSS property is
// observed in the widget tree. A property it cannot observe throws, so a cell
// is never passed by an assertion that reads nothing.

import 'package:ds_tokens/ds_tokens.dart';
import 'package:ds_ui/ds_ui.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';

const String _title = 'Title';
const String _description = 'Description';
const Key _leadingKey = ValueKey<String>('leading');
const Key _childKey = ValueKey<String>('child');

class DsCardStyleHarness {
  DsCardStyleHarness._(this._tester);

  final WidgetTester _tester;

  /// Pumps a card with every part: a leading box, a title, a description, a
  /// trailing box, a content box and a footer box. The card has no state
  /// (ADR 0020, rule 2), so any state in [states] throws.
  static Future<DsCardStyleHarness> pump(
    WidgetTester tester, {
    required DsColors colors,
    required DsCardTone tone,
    required DsCardVariant variant,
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
            child: DsCard(
              variant: variant,
              tone: tone,
              leading: const SizedBox(key: _leadingKey, width: 24, height: 24),
              title: const Text(_title),
              description: const Text(_description),
              trailing: const SizedBox(width: 40, height: 24),
              footer: const SizedBox(width: 80, height: 32),
              child: const SizedBox(key: _childKey, height: 16),
            ),
          ),
        ),
      ),
    );
    return DsCardStyleHarness._(tester);
  }

  /// Nothing to release: no state uses a pointer.
  Future<void> dispose() async {}

  DecoratedBox get _surface =>
      _tester.widget<DecoratedBox>(find.byKey(DsCard.surfaceKey));

  BoxDecoration get _decoration {
    final Decoration decoration = _surface.decoration;
    if (decoration is! BoxDecoration) {
      throw StateError('Expected a BoxDecoration, got $decoration');
    }
    return decoration;
  }

  BorderSide get _border {
    final BoxBorder? border = _decoration.border;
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

  /// The padding of the card's content box, without the border drawn inside
  /// it (CSS `border-box`).
  double get _padding {
    final Widget child = _surface.child!;
    if (child is! Padding) throw StateError('Expected a Padding, got $child');
    final EdgeInsets p = child.padding.resolve(TextDirection.ltr);
    final double border = _border.width;
    return _uniform('padding', <double>[
      p.left - border,
      p.top - border,
      p.right - border,
      p.bottom - border,
    ]);
  }

  TextStyle _richTextStyle(Finder of) => _tester
      .widget<RichText>(
        find.descendant(of: of, matching: find.byType(RichText)),
      )
      .text
      .style!;

  /// The value the widget rendered for a CSS [property] of a [part]; `root` is
  /// the surface, `header` the header row, `title` and `description` its texts.
  Object? read(String property, {String part = 'root', String? slot}) {
    switch ((part, slot)) {
      case ('root', null):
        return _readRoot(property);
      case ('header', null):
        return _readHeader(property);
      case ('title', null):
        return _readText(find.text(_title), property, part);
      case ('description', null):
        return _readText(find.text(_description), property, part);
    }
    throw UnsupportedError(
      'The harness cannot observe $property of $part${slot == null ? '' : '>$slot'}',
    );
  }

  Object? _readRoot(String property) {
    switch (property) {
      case 'backgroundColor':
        return _decoration.color;
      case 'borderColor':
        return _border.color;
      case 'borderWidth':
        return _border.width;
      case 'borderStyle':
        return _border.style;
      case 'borderRadius':
        return _radius;
      case 'boxShadow':
        return _decoration.boxShadow;
      case 'gap':
        // The space between two children of the card's column: the header
        // and the content.
        return _tester.getRect(find.byKey(_childKey)).top -
            _tester.getRect(find.byKey(DsCard.headerKey)).bottom;
      case 'padding':
        return _padding;
    }
    throw UnsupportedError('The harness cannot observe $property of root');
  }

  Object? _readHeader(String property) {
    switch (property) {
      case 'columnGap':
        // The space between the leading item and the texts.
        return _tester.getRect(find.text(_title)).left -
            _tester.getRect(find.byKey(_leadingKey)).right;
      case 'rowGap':
        // The space between the title and the description, stacked.
        return _tester.getRect(find.text(_description)).top -
            _tester.getRect(find.text(_title)).bottom;
    }
    throw UnsupportedError('The harness cannot observe $property of header');
  }

  Object? _readText(Finder text, String property, String part) {
    final TextStyle style = _richTextStyle(text);
    switch (property) {
      case 'color':
        return style.color;
      case 'fontFamily':
        return style.fontFamily;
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
