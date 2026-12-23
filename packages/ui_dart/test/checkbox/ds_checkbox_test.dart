// Hand-written. DsCheckbox's API and behaviour; its style is checked by the
// generated ds_checkbox_style_generated_test.dart.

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

/// The `Checkbox.Root` entry of Checkbox.props.json, the API this widget
/// mirrors.
Map<String, dynamic> _reactProps() {
  final File file = File('../react/src/checkbox/Checkbox.props.json');
  final Map<String, dynamic> json =
      jsonDecode(file.readAsStringSync()) as Map<String, dynamic>;
  final Map<String, dynamic> components =
      json['components'] as Map<String, dynamic>;
  final Map<String, dynamic> root =
      components['Checkbox.Root'] as Map<String, dynamic>;
  return root['props'] as Map<String, dynamic>;
}

/// `"md" | "lg"` -> [md, lg].
List<String> _union(String type) =>
    type.split('|').map((s) => s.trim().replaceAll('"', '')).toList();

/// `'md'` -> md.
String _default(String value) => value.replaceAll("'", '');

/// A checkbox that keeps its own value, as an app does, and records each
/// change.
class _Toggle extends StatefulWidget {
  const _Toggle({
    required this.changes,
    this.enabled = true,
    this.indeterminate = false,
  });

  final List<bool> changes;
  final bool enabled;
  final bool indeterminate;

  @override
  State<_Toggle> createState() => _ToggleState();
}

class _ToggleState extends State<_Toggle> {
  bool _value = false;
  late bool _indeterminate = widget.indeterminate;

  @override
  Widget build(BuildContext context) => DsCheckbox(
    value: _value,
    indeterminate: _indeterminate,
    onChanged: widget.enabled
        ? (v) {
            widget.changes.add(v);
            setState(() {
              _value = v;
              _indeterminate = false;
            });
          }
        : null,
  );
}

void main() {
  group('the API mirrors Checkbox.props.json', () {
    final Map<String, dynamic> props = _reactProps();

    test('size is the one own prop, with the same values and default', () {
      final Iterable<String> own = props.entries
          .where((e) => (e.value as Map<String, dynamic>)['origin'] == 'ds')
          .map((e) => e.key);
      expect(own, <String>['size']);
      final Map<String, dynamic> size = props['size'] as Map<String, dynamic>;
      expect(
        DsCheckboxSize.values.map((v) => v.name),
        _union(size['type'] as String),
      );
      const checkbox = DsCheckbox(value: false, onChanged: null);
      expect(checkbox.size.name, _default(size['default'] as String));
    });

    test('indeterminate is false by default, as in Base UI', () {
      final Map<String, dynamic> indeterminate =
          props['indeterminate'] as Map<String, dynamic>;
      const checkbox = DsCheckbox(value: false, onChanged: null);
      expect('${checkbox.indeterminate}', indeterminate['default']);
    });
  });

  testWidgets('a tap toggles it', (tester) async {
    final List<bool> changes = <bool>[];
    await tester.pumpWidget(_app(_Toggle(changes: changes)));
    await tester.tap(find.byType(DsCheckbox));
    await tester.pump();
    expect(changes, <bool>[true]);
    expect(find.byIcon(Icons.check), findsOneWidget);

    await tester.tap(find.byType(DsCheckbox));
    await tester.pump();
    expect(changes, <bool>[true, false]);
    expect(find.byKey(DsCheckbox.indicatorKey), findsNothing);
  });

  testWidgets('a tap on an indeterminate box asks for the opposite value', (
    tester,
  ) async {
    final List<bool> changes = <bool>[];
    await tester.pumpWidget(
      _app(_Toggle(changes: changes, indeterminate: true)),
    );
    expect(find.byIcon(Icons.remove), findsOneWidget);
    await tester.tap(find.byType(DsCheckbox));
    await tester.pump();
    expect(changes, <bool>[true]);
    expect(find.byIcon(Icons.check), findsOneWidget);
  });

  testWidgets('Space and Enter toggle it from the keyboard', (tester) async {
    final List<bool> changes = <bool>[];
    await tester.pumpWidget(_app(_Toggle(changes: changes)));
    await tester.sendKeyEvent(LogicalKeyboardKey.tab);
    await tester.sendKeyEvent(LogicalKeyboardKey.space);
    await tester.pump();
    await tester.sendKeyEvent(LogicalKeyboardKey.enter);
    await tester.pump();
    expect(changes, <bool>[true, false]);
  });

  testWidgets('without onChanged it is disabled: no tap, no focus', (
    tester,
  ) async {
    final List<bool> changes = <bool>[];
    await tester.pumpWidget(_app(_Toggle(changes: changes, enabled: false)));
    await tester.tap(find.byType(DsCheckbox), warnIfMissed: false);
    await tester.sendKeyEvent(LogicalKeyboardKey.tab);
    await tester.sendKeyEvent(LogicalKeyboardKey.space);
    await tester.pump();
    expect(changes, isEmpty);
    final Decoration ring = tester
        .widget<DecoratedBox>(find.byKey(DsCheckbox.focusRingKey))
        .decoration;
    expect(ring, isNot(isA<ShapeDecoration>()));
  });

  testWidgets('it is announced as a checkbox with its checked state', (
    tester,
  ) async {
    final SemanticsHandle handle = tester.ensureSemantics();
    await tester.pumpWidget(_app(DsCheckbox(value: true, onChanged: (_) {})));
    expect(
      tester.getSemantics(find.byKey(DsCheckbox.boxKey)),
      matchesSemantics(
        hasCheckedState: true,
        isChecked: true,
        hasEnabledState: true,
        isEnabled: true,
        isFocusable: true,
        hasTapAction: true,
        hasFocusAction: true,
      ),
    );

    await tester.pumpWidget(
      _app(DsCheckbox(value: false, indeterminate: true, onChanged: (_) {})),
    );
    expect(
      tester.getSemantics(find.byKey(DsCheckbox.boxKey)),
      matchesSemantics(
        hasCheckedState: true,
        isCheckStateMixed: true,
        hasEnabledState: true,
        isEnabled: true,
        isFocusable: true,
        hasTapAction: true,
        hasFocusAction: true,
      ),
    );

    await tester.pumpWidget(
      _app(const DsCheckbox(value: false, onChanged: null)),
    );
    expect(
      tester.getSemantics(find.byKey(DsCheckbox.boxKey)),
      matchesSemantics(hasCheckedState: true, hasEnabledState: true),
    );
    handle.dispose();
  });

  testWidgets('the focus ring shows for keyboard focus only', (tester) async {
    final List<bool> changes = <bool>[];
    await tester.pumpWidget(_app(_Toggle(changes: changes)));
    Decoration ring() => tester
        .widget<DecoratedBox>(find.byKey(DsCheckbox.focusRingKey))
        .decoration;

    expect(ring(), isNot(isA<ShapeDecoration>()));
    await tester.sendKeyEvent(LogicalKeyboardKey.tab);
    await tester.pump();
    expect(ring(), isA<ShapeDecoration>());
  });

  testWidgets('the icon is decorative and drawn only while checked or '
      'indeterminate', (tester) async {
    await tester.pumpWidget(
      _app(const DsCheckbox(value: false, onChanged: null)),
    );
    expect(find.byKey(DsCheckbox.indicatorKey), findsNothing);
    for (final (bool value, bool indeterminate) in <(bool, bool)>[
      (true, false),
      (false, true),
    ]) {
      await tester.pumpWidget(
        _app(
          DsCheckbox(
            value: value,
            indeterminate: indeterminate,
            onChanged: null,
          ),
        ),
      );
      expect(
        find.ancestor(
          of: find.byKey(DsCheckbox.indicatorKey),
          matching: find.byType(ExcludeSemantics),
        ),
        findsOneWidget,
      );
    }
  });
}
