// Hand-written. DsButton's API and behaviour; its style is checked by the
// generated ds_button_style_generated_test.dart.

import 'dart:convert';
import 'dart:io';

import 'package:ds_tokens/ds_tokens.dart';
import 'package:ds_ui/ds_ui.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';

Widget _app(Widget child) => MaterialApp(
  theme: ThemeData(extensions: const <ThemeExtension<dynamic>>[DsColors.light]),
  home: Scaffold(body: Center(child: child)),
);

/// The `Button` entry of Button.props.json, the API this widget mirrors.
Map<String, dynamic> _reactProps() {
  final File file = File('../react/src/button/Button.props.json');
  final Map<String, dynamic> json =
      jsonDecode(file.readAsStringSync()) as Map<String, dynamic>;
  final Map<String, dynamic> components =
      json['components'] as Map<String, dynamic>;
  final Map<String, dynamic> button =
      components['Button'] as Map<String, dynamic>;
  return button['props'] as Map<String, dynamic>;
}

/// `"sm" | "md" | "lg"` -> [sm, md, lg].
List<String> _union(String type) =>
    type.split('|').map((s) => s.trim().replaceAll('"', '')).toList();

/// `'md'` -> md.
String _default(String value) => value.replaceAll("'", '');

void main() {
  group('the API mirrors Button.props.json', () {
    final Map<String, dynamic> props = _reactProps();

    test('variant has the same values and default', () {
      final Map<String, dynamic> variant =
          props['variant'] as Map<String, dynamic>;
      expect(
        DsButtonVariant.values.map((v) => v.name),
        _union(variant['type'] as String),
      );
      const button = DsButton(onPressed: null, child: Text('Label'));
      expect(button.variant.name, _default(variant['default'] as String));
    });

    test('size has the same values and default', () {
      final Map<String, dynamic> size = props['size'] as Map<String, dynamic>;
      expect(
        DsButtonSize.values.map((v) => v.name),
        _union(size['type'] as String),
      );
      const button = DsButton(onPressed: null, child: Text('Label'));
      expect(button.size.name, _default(size['default'] as String));
    });
  });

  testWidgets('a tap calls onPressed', (tester) async {
    var taps = 0;
    await tester.pumpWidget(
      _app(DsButton(onPressed: () => taps++, child: const Text('Label'))),
    );
    await tester.tap(find.byType(DsButton));
    expect(taps, 1);
  });

  testWidgets('without onPressed it is disabled and ignores taps', (
    tester,
  ) async {
    await tester.pumpWidget(
      _app(const DsButton(onPressed: null, child: Text('Label'))),
    );
    await tester.tap(find.byType(DsButton), warnIfMissed: false);
    final TextButton button = tester.widget(find.byType(TextButton));
    expect(button.enabled, isFalse);
  });

  testWidgets('Enter and Space activate it from the keyboard', (tester) async {
    var taps = 0;
    await tester.pumpWidget(
      _app(DsButton(onPressed: () => taps++, child: const Text('Label'))),
    );
    await tester.sendKeyEvent(LogicalKeyboardKey.tab);
    await tester.sendKeyEvent(LogicalKeyboardKey.enter);
    await tester.pump();
    await tester.sendKeyEvent(LogicalKeyboardKey.space);
    await tester.pump();
    expect(taps, 2);
  });

  testWidgets('it is announced as an enabled button with its label', (
    tester,
  ) async {
    final SemanticsHandle handle = tester.ensureSemantics();
    await tester.pumpWidget(
      _app(DsButton(onPressed: () {}, child: const Text('Save'))),
    );
    expect(
      tester.getSemantics(find.text('Save')),
      matchesSemantics(
        label: 'Save',
        isButton: true,
        hasEnabledState: true,
        isEnabled: true,
        isFocusable: true,
        hasTapAction: true,
        hasFocusAction: true,
      ),
    );
    handle.dispose();
  });

  testWidgets('disabled, it is announced as a disabled button', (tester) async {
    final SemanticsHandle handle = tester.ensureSemantics();
    await tester.pumpWidget(
      _app(const DsButton(onPressed: null, child: Text('Save'))),
    );
    expect(
      tester.getSemantics(find.text('Save')),
      matchesSemantics(label: 'Save', isButton: true, hasEnabledState: true),
    );
    handle.dispose();
  });

  testWidgets('a touch does not apply the hover fill (pointer-only hover)', (
    tester,
  ) async {
    await tester.pumpWidget(
      _app(DsButton(onPressed: () {}, child: const Text('Label'))),
    );
    final TestGesture touch = await tester.createGesture();
    await touch.addPointer(location: tester.getCenter(find.byType(DsButton)));
    await tester.pump();
    final Material material = tester.widget(
      find.descendant(
        of: find.byType(DsButton),
        matching: find.byType(Material),
      ),
    );
    expect(material.color, DsColors.light.brandDefault);
    await touch.removePointer();
  });

  testWidgets('the focus ring shows for keyboard focus only', (tester) async {
    await tester.pumpWidget(
      _app(DsButton(onPressed: () {}, child: const Text('Label'))),
    );
    Decoration ring() => tester
        .widget<DecoratedBox>(find.byKey(DsButton.focusRingKey))
        .decoration;

    await tester.sendKeyEvent(LogicalKeyboardKey.tab);
    await tester.pump();
    expect(ring(), isA<ShapeDecoration>());

    // A touch switches Flutter to not showing focus, as `:focus-visible` does.
    await tester.tap(find.byType(DsButton));
    await tester.pump();
    expect(ring(), isNot(isA<ShapeDecoration>()));
  });
}
