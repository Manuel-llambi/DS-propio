// Hand-written. DsCheckboxChip's API and behaviour; its style is checked by the
// generated ds_checkbox_chip_style_generated_test.dart.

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

/// A chip that keeps its own value, as an app does, and records each change.
class _Toggle extends StatefulWidget {
  const _Toggle({required this.changes, this.enabled = true});

  final List<bool> changes;
  final bool enabled;

  @override
  State<_Toggle> createState() => _ToggleState();
}

class _ToggleState extends State<_Toggle> {
  bool _value = false;

  @override
  Widget build(BuildContext context) => DsCheckboxChip(
    value: _value,
    onChanged: widget.enabled
        ? (v) {
            widget.changes.add(v);
            setState(() => _value = v);
          }
        : null,
    child: const Text('Pending'),
  );
}

void main() {
  test('CheckboxChip has no prop of its own, so the widget adds none', () {
    final File file = File(
      '../react/src/checkbox-chip/CheckboxChip.props.json',
    );
    final Map<String, dynamic> json =
        jsonDecode(file.readAsStringSync()) as Map<String, dynamic>;
    final Map<String, dynamic> components =
        json['components'] as Map<String, dynamic>;
    final Map<String, dynamic> chip =
        components['CheckboxChip'] as Map<String, dynamic>;
    final Map<String, dynamic> props = chip['props'] as Map<String, dynamic>;
    final Iterable<dynamic> own = props.values.where(
      (p) => (p as Map<String, dynamic>)['origin'] != 'base-ui',
    );
    expect(own, isEmpty);
  });

  testWidgets('a tap anywhere on the pill toggles it', (tester) async {
    final List<bool> changes = <bool>[];
    await tester.pumpWidget(_app(_Toggle(changes: changes)));
    // The label, not the box: the whole pill is the control.
    await tester.tap(find.text('Pending'));
    await tester.pump();
    expect(changes, <bool>[true]);
    expect(find.byKey(DsCheckboxChip.indicatorKey), findsOneWidget);

    await tester.tap(find.byKey(DsCheckboxChip.boxKey));
    await tester.pump();
    expect(changes, <bool>[true, false]);
    expect(find.byKey(DsCheckboxChip.indicatorKey), findsNothing);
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
    await tester.tap(find.text('Pending'), warnIfMissed: false);
    await tester.sendKeyEvent(LogicalKeyboardKey.tab);
    await tester.sendKeyEvent(LogicalKeyboardKey.space);
    await tester.pump();
    expect(changes, isEmpty);
    final Decoration ring = tester
        .widget<DecoratedBox>(find.byKey(DsCheckboxChip.focusRingKey))
        .decoration;
    expect(ring, isNot(isA<ShapeDecoration>()));
  });

  testWidgets('it is announced as a checkbox named by its label', (
    tester,
  ) async {
    final SemanticsHandle handle = tester.ensureSemantics();
    await tester.pumpWidget(
      _app(
        DsCheckboxChip(value: true, onChanged: (_) {}, child: const Text('A')),
      ),
    );
    expect(
      tester.getSemantics(find.text('A')),
      matchesSemantics(
        label: 'A',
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
      _app(
        const DsCheckboxChip(value: false, onChanged: null, child: Text('A')),
      ),
    );
    expect(
      tester.getSemantics(find.text('A')),
      matchesSemantics(
        label: 'A',
        hasCheckedState: true,
        hasEnabledState: true,
      ),
    );
    handle.dispose();
  });

  testWidgets('the focus ring shows for keyboard focus only', (tester) async {
    final List<bool> changes = <bool>[];
    await tester.pumpWidget(_app(_Toggle(changes: changes)));
    Decoration ring() => tester
        .widget<DecoratedBox>(find.byKey(DsCheckboxChip.focusRingKey))
        .decoration;

    expect(ring(), isNot(isA<ShapeDecoration>()));
    await tester.sendKeyEvent(LogicalKeyboardKey.tab);
    await tester.pump();
    expect(ring(), isA<ShapeDecoration>());
  });

  testWidgets('the check is decorative and drawn only while checked', (
    tester,
  ) async {
    await tester.pumpWidget(
      _app(
        const DsCheckboxChip(value: false, onChanged: null, child: Text('A')),
      ),
    );
    expect(find.byKey(DsCheckboxChip.indicatorKey), findsNothing);
    await tester.pumpWidget(
      _app(
        const DsCheckboxChip(value: true, onChanged: null, child: Text('A')),
      ),
    );
    expect(
      find.ancestor(
        of: find.byKey(DsCheckboxChip.indicatorKey),
        matching: find.byType(ExcludeSemantics),
      ),
      findsOneWidget,
    );
  });
}
