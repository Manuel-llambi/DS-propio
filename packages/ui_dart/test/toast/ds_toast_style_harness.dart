// Hand-written. How the generated style tests (ds_toast_style_generated_test.dart)
// put a DsToast in a configuration and read what it rendered. The generator
// owns WHICH value each cell expects; this file owns HOW a CSS property is
// observed in the widget tree. A property it cannot observe throws, so a cell
// is never passed by an assertion that reads nothing.

import 'package:ds_tokens/ds_tokens.dart';
import 'package:ds_ui/ds_ui.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';

const Key _iconKey = ValueKey<String>('icon');
const String _title = 'Title';
const String _description = 'Description';

class DsToastStyleHarness {
  DsToastStyleHarness._(this._tester, this._appearance);

  final WidgetTester _tester;
  final DsToastAppearance _appearance;

  /// Pumps a toast with an icon, a title, a description and its actions (one
  /// in the default appearance, two in the card), then drives [states], named
  /// as in the contract: `type=success`, `type=warning`, `type=danger`, which
  /// set Base UI's `data-type` through the widget's `type`.
  static Future<DsToastStyleHarness> pump(
    WidgetTester tester, {
    required DsColors colors,
    required DsToastAppearance appearance,
    Set<String> states = const <String>{},
  }) async {
    const Map<String, DsToastType> types = <String, DsToastType>{
      'type=success': DsToastType.success,
      'type=warning': DsToastType.warning,
      'type=danger': DsToastType.danger,
    };
    final Set<String> unknown = states.difference(types.keys.toSet());
    if (unknown.isNotEmpty || states.length > 1) {
      throw ArgumentError('The harness cannot drive state(s) $states');
    }
    final DsToastType type = states.isEmpty
        ? DsToastType.neutral
        : types[states.single]!;
    final bool card = appearance == DsToastAppearance.card;
    await tester.pumpWidget(const SizedBox());
    await tester.pumpWidget(
      MaterialApp(
        theme: ThemeData(extensions: <ThemeExtension<dynamic>>[colors]),
        home: Scaffold(
          body: Center(
            child: SizedBox(
              width: 400,
              child: DsToast(
                appearance: appearance,
                type: type,
                icon: const Icon(Icons.info_outline, key: _iconKey),
                title: _title,
                description: _description,
                actions: <Widget>[
                  if (card)
                    DsButton(
                      variant: DsButtonVariant.outline,
                      onPressed: () {},
                      child: const Text('Close'),
                    ),
                  DsButton(onPressed: () {}, child: const Text('Action')),
                ],
              ),
            ),
          ),
        ),
      ),
    );
    return DsToastStyleHarness._(tester, appearance);
  }

  /// Nothing to release: no state uses a pointer.
  Future<void> dispose() async {}

  Finder get _surface => find.byKey(DsToast.surfaceKey);

  DecoratedBox get _surfaceBox => _tester.widget<DecoratedBox>(_surface);

  BoxDecoration _decorationOf(DecoratedBox box) {
    final Decoration decoration = box.decoration;
    if (decoration is! BoxDecoration) {
      throw StateError('Expected a BoxDecoration, got $decoration');
    }
    return decoration;
  }

  BorderSide get _border {
    final BoxBorder? border = _decorationOf(_surfaceBox).border;
    if (border is! Border || !border.isUniform) {
      throw StateError('Expected a uniform Border, got $border');
    }
    return border.top;
  }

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

  double _radius(BoxDecoration decoration) {
    final BorderRadius r = decoration.borderRadius!.resolve(TextDirection.ltr);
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

  double _inset(String what, Rect outer, Rect inner) => _uniform(what, <double>[
    inner.left - outer.left,
    inner.top - outer.top,
    outer.right - inner.right,
    outer.bottom - inner.bottom,
  ]);

  Rect _rect(Key key) => _tester.getRect(find.byKey(key));

  /// The space between the icon, with its margin, and the text.
  double get _columnGap =>
      _rect(DsToast.contentKey).left - _rect(DsToast.iconSlotKey).right;

  /// The padding of the toast's content box, without the border drawn inside
  /// it (CSS `border-box`).
  double get _padding {
    final Widget child = _surfaceBox.child!;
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

  /// The margin above the actions.
  double get _actionsMarginTop {
    final Padding padding = _tester.widget<Padding>(
      find.byKey(DsToast.actionsKey),
    );
    return padding.padding.resolve(TextDirection.ltr).top;
  }

  /// The value the widget rendered for a CSS [property] of a [part], or of one
  /// of its slots; `root` is the surface.
  Object? read(String property, {String part = 'root', String? slot}) {
    switch ((part, slot)) {
      case ('root', null):
        return _readRoot(property);
      case ('root', 'icon'):
        return _readIcon(property);
      case ('root', 'children'):
        // Every child of the card's root after the icon and the content: the
        // actions.
        if (property == 'marginTop') return _actionsMarginTop;
      case ('content', null):
        if (property == 'gap') {
          return _tester.getRect(find.text(_description)).top -
              _tester.getRect(find.text(_title)).bottom;
        }
      case ('title', null):
        return _readText(find.text(_title), property, part);
      case ('description', null):
        return _readText(find.text(_description), property, part);
      case ('action', null):
        if (property == 'marginTop') return _actionsMarginTop;
    }
    throw UnsupportedError(
      'The harness cannot observe $property of $part${slot == null ? '' : '>$slot'}',
    );
  }

  Object? _readRoot(String property) {
    final BoxDecoration decoration = _decorationOf(_surfaceBox);
    switch (property) {
      case 'backgroundColor':
        return decoration.color;
      case 'borderColor':
        return _border.color;
      case 'borderWidth':
        return _border.width;
      case 'borderStyle':
        return _border.style;
      case 'borderRadius':
        return _radius(decoration);
      case 'boxShadow':
        return decoration.boxShadow;
      case 'fontFamily':
        // Set on the root and inherited by the text, as in CSS.
        return _richTextStyle(find.text(_title)).fontFamily;
      case 'gap':
      case 'columnGap':
        return _columnGap;
      case 'rowGap':
        if (_appearance != DsToastAppearance.card) break;
        // The first line ends at the lower of the icon and the text.
        final double line = <double>[
          _rect(DsToast.iconSlotKey).bottom,
          _rect(DsToast.contentKey).bottom,
        ].reduce((a, b) => a > b ? a : b);
        return _rect(DsToast.actionsKey).top - line;
      case 'padding':
        return _padding;
    }
    throw UnsupportedError('The harness cannot observe $property of root');
  }

  Object? _readIcon(String property) {
    final Finder glyph = find.byKey(_iconKey);
    final DecoratedBox box = _tester.widget<DecoratedBox>(
      find.byKey(DsToast.iconBoxKey),
    );
    switch (property) {
      case 'color':
        return _richTextStyle(glyph).color;
      case 'width':
        return _tester.getSize(glyph).width;
      case 'height':
        return _tester.getSize(glyph).height;
      case 'backgroundColor':
        return _decorationOf(box).color;
      case 'borderRadius':
        return _radius(_decorationOf(box));
      case 'padding':
        return _inset(
          'padding',
          _rect(DsToast.iconBoxKey),
          _tester.getRect(glyph),
        );
      case 'marginInlineEnd':
        // Laid out left to right: the inline end is the right.
        return _rect(DsToast.iconSlotKey).right -
            _rect(DsToast.iconBoxKey).right;
    }
    throw UnsupportedError('The harness cannot observe $property of icon');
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
