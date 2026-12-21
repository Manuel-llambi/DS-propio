// Hand-written. How the generated style tests
// (ds_checkbox_chip_style_generated_test.dart) put a DsCheckboxChip in a state
// and read what it rendered. The generator owns WHICH value each cell expects;
// this file owns HOW a CSS property is observed in the widget tree. A property
// it cannot observe throws, so a cell is never passed by an assertion that
// reads nothing.

import 'package:ds_tokens/ds_tokens.dart';
import 'package:ds_ui/ds_ui.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';

const Key _chipKey = ValueKey<String>('chip');
const Key _checkedChipKey = ValueKey<String>('checkedChip');

class DsCheckboxChipStyleHarness {
  DsCheckboxChipStyleHarness._(this._tester, {required bool checked})
    : _checked = checked;

  final WidgetTester _tester;
  final bool _checked;

  /// Pumps a chip with a label, then drives [states], named as in the
  /// contract: `checked`, `focus-visible`, `disabled`.
  ///
  /// The check (`.indicator`) is mounted only while the box is checked, as
  /// Base UI mounts `Checkbox.Indicator`; its cells hold whenever it exists.
  /// So a checked, disabled chip is pumped below the one under test, and an
  /// indicator is read from it when the chip under test is unchecked. Being
  /// disabled, it is never a focus stop, and its opacity is on the pill, not
  /// on the indicator.
  static Future<DsCheckboxChipStyleHarness> pump(
    WidgetTester tester, {
    required DsColors colors,
    Set<String> states = const <String>{},
  }) async {
    const known = {'checked', 'focus-visible', 'disabled'};
    final unknown = states.difference(known);
    if (unknown.isNotEmpty) {
      throw ArgumentError('The harness cannot drive state(s) $unknown');
    }
    final bool checked = states.contains('checked');
    // A fresh tree, so no focus carries over from a previous configuration.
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
                DsCheckboxChip(
                  key: _chipKey,
                  value: checked,
                  onChanged: states.contains('disabled') ? null : (_) {},
                  child: const Text('Label'),
                ),
                const DsCheckboxChip(
                  key: _checkedChipKey,
                  value: true,
                  onChanged: null,
                  child: Text('Label'),
                ),
              ],
            ),
          ),
        ),
      ),
    );
    if (states.contains('focus-visible')) {
      // Keyboard focus: a key event also switches Flutter to showing focus.
      await tester.sendKeyEvent(LogicalKeyboardKey.tab);
    }
    await tester.pump();
    return DsCheckboxChipStyleHarness._(tester, checked: checked);
  }

  /// Nothing to release: no state holds a pointer.
  Future<void> dispose() async {}

  Finder get _chip => find.byKey(_chipKey);

  Finder _in(Finder chip, Key key) =>
      find.descendant(of: chip, matching: find.byKey(key));

  Finder get _pill => _in(_chip, DsCheckboxChip.pillKey);

  Finder get _box => _in(_chip, DsCheckboxChip.boxKey);

  /// The chip whose indicator is read: the one under test when it is checked,
  /// otherwise the checked chip below it.
  Finder get _indicator => _in(
    _checked ? _chip : find.byKey(_checkedChipKey),
    DsCheckboxChip.indicatorKey,
  );

  BoxDecoration _decorationOf(Finder decorated) {
    final Decoration decoration = _tester
        .widget<DecoratedBox>(decorated)
        .decoration;
    if (decoration is! BoxDecoration) {
      throw StateError('Expected a BoxDecoration, got $decoration');
    }
    return decoration;
  }

  BoxDecoration get _pillDecoration => _decorationOf(_pill);

  BoxDecoration get _boxDecoration => _decorationOf(
    find.descendant(of: _box, matching: find.byType(DecoratedBox)).first,
  );

  BorderSide _side(BoxDecoration decoration) {
    final BoxBorder? border = decoration.border;
    if (border is! Border || !border.isUniform) {
      throw StateError('Expected a uniform Border, got $border');
    }
    return border.top;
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

  /// The focus ring, or null when none is drawn.
  BorderSide? get _ring {
    final Decoration decoration = _tester
        .widget<DecoratedBox>(_in(_chip, DsCheckboxChip.focusRingKey))
        .decoration;
    if (decoration is! ShapeDecoration) return null;
    final ShapeBorder shape = decoration.shape;
    return shape is OutlinedBorder ? shape.side : null;
  }

  TextStyle _richTextStyle(Finder of) => _tester
      .widget<RichText>(
        find.descendant(of: of, matching: find.byType(RichText)),
      )
      .text
      .style!;

  Finder get _label => _in(_chip, DsCheckboxChip.labelKey);

  double _uniform(String what, List<double> sides) {
    if (sides.any((s) => (s - sides.first).abs() > 1e-9)) {
      throw StateError('$what is not the same on every side: $sides');
    }
    return sides.first;
  }

  /// The space between the pill's border and the row that holds the box and
  /// the label: the pill's padding (CSS `border-box`).
  EdgeInsets get _padding {
    final Rect pill = _tester.getRect(_pill);
    final Rect row = _tester.getRect(
      find.descendant(of: _pill, matching: find.byType(Row)).first,
    );
    final double border = _side(_pillDecoration).width;
    return EdgeInsets.fromLTRB(
      row.left - pill.left - border,
      row.top - pill.top - border,
      pill.right - row.right - border,
      pill.bottom - row.bottom - border,
    );
  }

  /// The value the widget rendered for a CSS [property] of a [part], or of one
  /// of its slots; `root` is the pill.
  Object? read(String property, {String part = 'root', String? slot}) {
    switch ((part, slot)) {
      case ('root', null):
        return _readRoot(property);
      case ('box', null):
        return _readBox(property);
      case ('indicator', null):
        if (property == 'color') return _richTextStyle(_indicator).color;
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
        return _pillDecoration.color;
      case 'borderColor':
        return _side(_pillDecoration).color;
      case 'borderWidth':
        return _side(_pillDecoration).width;
      case 'borderStyle':
        return _side(_pillDecoration).style;
      case 'borderRadius':
        return _radius(_pillDecoration);
      case 'color':
        return _richTextStyle(_label).color;
      case 'fontFamily':
        return _richTextStyle(_label).fontFamily;
      case 'fontSize':
        return _richTextStyle(_label).fontSize;
      case 'fontWeight':
        return _richTextStyle(_label).fontWeight;
      case 'lineHeight':
        // One line of label: its laid-out height is the line height.
        return _tester.getSize(_label).height;
      case 'gap':
        return _tester.getRect(_label).left - _tester.getRect(_box).right;
      case 'minHeight':
        return _tester
            .widget<ConstrainedBox>(_in(_chip, DsCheckboxChip.minHeightKey))
            .constraints
            .minHeight;
      case 'paddingTop':
        return _padding.top;
      case 'paddingRight':
        return _padding.right;
      case 'paddingBottom':
        return _padding.bottom;
      case 'paddingLeft':
        return _padding.left;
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
        // Drawn outside the box that wraps the pill: the gap between the
        // pill's edge and the ring is the gap between the two boxes.
        final Rect ringBox = _tester.getRect(
          _in(_chip, DsCheckboxChip.focusRingKey),
        );
        final Rect pill = _tester.getRect(_pill);
        return _uniform('outlineOffset', <double>[
          pill.left - ringBox.left,
          pill.top - ringBox.top,
          ringBox.right - pill.right,
          ringBox.bottom - pill.bottom,
        ]);
      case 'opacity':
        final Finder opacity = find.descendant(
          of: _chip,
          matching: find.byType(Opacity),
          matchRoot: true,
        );
        if (opacity.evaluate().isEmpty) return 1.0;
        return _tester.widget<Opacity>(opacity.first).opacity;
    }
    throw UnsupportedError('The harness cannot observe $property of root');
  }

  Object? _readBox(String property) {
    switch (property) {
      case 'backgroundColor':
        return _boxDecoration.color;
      case 'borderColor':
        return _side(_boxDecoration).color;
      case 'borderWidth':
        return _side(_boxDecoration).width;
      case 'borderStyle':
        return _side(_boxDecoration).style;
      case 'borderRadius':
        return _radius(_boxDecoration);
      case 'width':
        return _tester.getSize(_box).width;
      case 'height':
        return _tester.getSize(_box).height;
      case 'padding':
        // The area the check is centred in starts right after the border.
        final Rect box = _tester.getRect(_box);
        final Rect content = _tester.getRect(
          _in(_chip, DsCheckboxChip.boxContentKey),
        );
        final double border = _side(_boxDecoration).width;
        return _uniform('padding', <double>[
          content.left - box.left - border,
          content.top - box.top - border,
          box.right - content.right - border,
          box.bottom - content.bottom - border,
        ]);
    }
    throw UnsupportedError('The harness cannot observe $property of box');
  }
}

/// Doubles are compared with a tolerance, everything else by equality.
Matcher styleValue(Object expected) =>
    expected is double ? moreOrLessEquals(expected) : equals(expected);
