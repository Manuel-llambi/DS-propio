// Hand-written. How the generated style tests (ds_drawer_style_generated_test.dart)
// put a DsDrawer in a configuration and read what it rendered. The generator
// owns WHICH value each cell expects; this file owns HOW a CSS property is
// observed in the widget tree. A property it cannot observe throws, so a cell
// is never passed by an assertion that reads nothing.

import 'package:ds_tokens/ds_tokens.dart';
import 'package:ds_ui/ds_ui.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';

const String _title = 'Title';
const String _description = 'Description';
const Key _trailingKey = ValueKey<String>('trailing');
const Key _contentKey = ValueKey<String>('content');

class DsDrawerStyleHarness {
  DsDrawerStyleHarness._(this._tester);

  final WidgetTester _tester;

  /// Pumps a drawer with the grabber, a title, a description, a trailing
  /// item and a content, then drives
  /// [states], named as in the contract: `swipe-direction=right` and
  /// `swipe-direction=down`, Base UI's `data-swipe-direction`, set through the
  /// widget's `side`. With no state it is the widget's default side.
  static Future<DsDrawerStyleHarness> pump(
    WidgetTester tester, {
    required DsColors colors,
    Set<String> states = const <String>{},
  }) async {
    const Map<String, DsDrawerSide> sides = <String, DsDrawerSide>{
      'swipe-direction=right': DsDrawerSide.right,
      'swipe-direction=down': DsDrawerSide.bottom,
    };
    final Set<String> unknown = states.difference(sides.keys.toSet());
    if (unknown.isNotEmpty || states.length > 1) {
      throw ArgumentError('The harness cannot drive state(s) $states');
    }
    const DsDrawer defaults = DsDrawer();
    final DsDrawerSide side = states.isEmpty
        ? defaults.side
        : sides[states.single]!;
    await tester.pumpWidget(const SizedBox());
    await tester.pumpWidget(
      MaterialApp(
        theme: ThemeData(extensions: <ThemeExtension<dynamic>>[colors]),
        home: Scaffold(
          body: Align(
            alignment: side == DsDrawerSide.right
                ? Alignment.centerRight
                : Alignment.bottomCenter,
            child: DsDrawer(
              side: side,
              showGrabber: true,
              title: const Text(_title),
              description: const Text(_description),
              trailing: const SizedBox(
                key: _trailingKey,
                width: 24,
                height: 24,
              ),
              child: const SizedBox(key: _contentKey, height: 40),
            ),
          ),
        ),
      ),
    );
    return DsDrawerStyleHarness._(tester);
  }

  /// Nothing to release: no state uses a pointer.
  Future<void> dispose() async {}

  Finder get _surface => find.byKey(DsDrawer.surfaceKey);

  DecoratedBox get _surfaceBox => _tester.widget<DecoratedBox>(_surface);

  BoxDecoration get _decoration {
    final Decoration decoration = _surfaceBox.decoration;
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

  BorderRadius get _radius =>
      _decoration.borderRadius!.resolve(TextDirection.ltr);

  /// A corner's radius; CSS rounds it the same along both axes.
  double _corner(Radius r) {
    if ((r.x - r.y).abs() > 1e-9) {
      throw StateError('The corner is elliptical: $r');
    }
    return r.x;
  }

  TextStyle _richTextStyle(Finder of) => _tester
      .widget<RichText>(
        find.descendant(of: of, matching: find.byType(RichText)),
      )
      .text
      .style!;

  /// The padding of the popup's content box, without the border drawn inside
  /// it (CSS `border-box`).
  EdgeInsets get _padding {
    final Widget child = _surfaceBox.child!;
    if (child is! Padding) throw StateError('Expected a Padding, got $child');
    final double border = _border.width;
    return child.padding.resolve(TextDirection.ltr) - EdgeInsets.all(border);
  }

  double _uniform(String what, List<double> sides) {
    if (sides.any((s) => (s - sides.first).abs() > 1e-9)) {
      throw StateError('$what is not the same on every side: $sides');
    }
    return sides.first;
  }

  /// The value the widget rendered for a CSS [property] of a [part], or of one
  /// of its slots; `popup` is the surface.
  Object? read(String property, {String part = 'root', String? slot}) {
    switch ((part, slot)) {
      case ('popup', null):
        return _readPopup(property);
      case ('title', null):
        return _readText(find.text(_title), property, part);
      case ('description', null):
        return _readText(find.text(_description), property, part);
      case ('grabber', null):
        return _readGrabber(property);
      case ('header', null):
        return _readHeader(property);
    }
    throw UnsupportedError(
      'The harness cannot observe $property of $part${slot == null ? '' : '>$slot'}',
    );
  }

  Object? _readPopup(String property) {
    switch (property) {
      case 'backgroundColor':
        return _decoration.color;
      case 'borderColor':
        return _border.color;
      case 'borderWidth':
        return _border.width;
      case 'borderStyle':
        return _border.style;
      case 'borderTopLeftRadius':
        return _corner(_radius.topLeft);
      case 'borderTopRightRadius':
        return _corner(_radius.topRight);
      case 'borderBottomLeftRadius':
        return _corner(_radius.bottomLeft);
      case 'borderBottomRightRadius':
        return _corner(_radius.bottomRight);
      case 'boxShadow':
        return _decoration.boxShadow;
      case 'fontFamily':
        // Set on the popup and inherited by the text, as in CSS.
        return _richTextStyle(find.text(_title)).fontFamily;
      case 'gap':
        // The space between two children of the popup's column: the header
        // and the content.
        return _tester.getRect(find.byKey(_contentKey)).top -
            _tester.getRect(find.byKey(DsDrawer.headerKey)).bottom;
      case 'padding':
        final EdgeInsets p = _padding;
        return _uniform('padding', <double>[p.left, p.top, p.right, p.bottom]);
      case 'paddingTop':
        return _padding.top;
      case 'paddingRight':
        return _padding.right;
      case 'paddingBottom':
        return _padding.bottom;
      case 'paddingLeft':
        return _padding.left;
      case 'width':
        return _tester.getSize(_surface).width;
    }
    throw UnsupportedError('The harness cannot observe $property of popup');
  }

  Object? _readGrabber(String property) {
    final Finder grabber = find.byKey(DsDrawer.grabberKey);
    switch (property) {
      case 'width':
        return _tester.getSize(grabber).width;
      case 'height':
        return _tester.getSize(grabber).height;
      case 'backgroundColor':
      case 'borderRadius':
        final Decoration decoration = _tester
            .widget<DecoratedBox>(
              find.descendant(of: grabber, matching: find.byType(DecoratedBox)),
            )
            .decoration;
        if (decoration is! BoxDecoration) {
          throw StateError('Expected a BoxDecoration, got $decoration');
        }
        if (property == 'backgroundColor') return decoration.color;
        final BorderRadius radius = decoration.borderRadius!.resolve(
          TextDirection.ltr,
        );
        return _uniform('borderRadius', <double>[
          _corner(radius.topLeft),
          _corner(radius.topRight),
          _corner(radius.bottomRight),
          _corner(radius.bottomLeft),
        ]);
    }
    throw UnsupportedError('The harness cannot observe $property of grabber');
  }

  Object? _readHeader(String property) {
    switch (property) {
      case 'rowGap':
        // Between the title and the description, stacked in one column.
        return _tester.getRect(find.text(_description)).top -
            _tester.getRect(find.text(_title)).bottom;
      case 'columnGap':
        // Between the text column, which takes the remaining width, and the
        // trailing item after it.
        return _tester.getRect(find.byKey(_trailingKey)).left -
            _tester.getRect(find.text(_title)).right;
    }
    throw UnsupportedError('The harness cannot observe $property of header');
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
