// Hand-written. DsInput's API and behaviour; its style is checked by the
// generated ds_input_style_generated_test.dart.

import 'dart:convert';
import 'dart:io';

import 'package:ds_tokens/ds_tokens.dart';
import 'package:ds_ui/ds_ui.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';

Widget _app(Widget child) => MaterialApp(
  theme: ThemeData(extensions: const <ThemeExtension<dynamic>>[DsColors.light]),
  home: Scaffold(
    body: Center(child: SizedBox(width: 240, child: child)),
  ),
);

/// The `Input` entry of Input.props.json, the API this widget mirrors.
Map<String, dynamic> _reactProps() {
  final File file = File('../react/src/input/Input.props.json');
  final Map<String, dynamic> json =
      jsonDecode(file.readAsStringSync()) as Map<String, dynamic>;
  final Map<String, dynamic> components =
      json['components'] as Map<String, dynamic>;
  final Map<String, dynamic> input =
      components['Input'] as Map<String, dynamic>;
  return input['props'] as Map<String, dynamic>;
}

void main() {
  test('leadingIcon is an optional prop of Input.props.json', () {
    final Map<String, dynamic> leadingIcon =
        _reactProps()['leadingIcon'] as Map<String, dynamic>;
    expect(leadingIcon['required'], isFalse);
    expect(const DsInput().leadingIcon, isNull);
  });

  testWidgets('typing calls onChanged with the value', (tester) async {
    final List<String> values = <String>[];
    await tester.pumpWidget(_app(DsInput(onChanged: values.add)));
    await tester.enterText(find.byType(TextField), 'hello');
    expect(values, <String>['hello']);
  });

  testWidgets('disabled, it cannot be focused or edited', (tester) async {
    final TextEditingController controller = TextEditingController();
    addTearDown(controller.dispose);
    await tester.pumpWidget(
      _app(DsInput(controller: controller, enabled: false)),
    );
    final TextField field = tester.widget(find.byType(TextField));
    expect(field.enabled, isFalse);
    await tester.tap(find.byType(DsInput), warnIfMissed: false);
    await tester.pump();
    expect(tester.testTextInput.hasAnyClients, isFalse);
    expect(controller.text, isEmpty);
  });

  testWidgets('the leading icon renders before the value', (tester) async {
    const Key icon = ValueKey<String>('icon');
    await tester.pumpWidget(
      _app(const DsInput(leadingIcon: Icon(Icons.search, key: icon))),
    );
    expect(find.byKey(icon), findsOneWidget);
    expect(
      tester.getRect(find.byKey(icon)).right,
      lessThanOrEqualTo(tester.getRect(find.byType(TextField)).left),
    );
  });

  testWidgets('without a leading icon, only the field is drawn', (
    tester,
  ) async {
    await tester.pumpWidget(_app(const DsInput()));
    expect(find.byType(Icon), findsNothing);
  });

  testWidgets('the leading icon is hidden from assistive technology', (
    tester,
  ) async {
    final SemanticsHandle handle = tester.ensureSemantics();
    await tester.pumpWidget(
      _app(
        const DsInput(leadingIcon: Icon(Icons.search, semanticLabel: 'Search')),
      ),
    );
    expect(find.bySemanticsLabel('Search'), findsNothing);
    handle.dispose();
  });

  testWidgets('the placeholder shows while the value is empty', (tester) async {
    await tester.pumpWidget(_app(const DsInput(hintText: 'Search habits')));
    expect(find.text('Search habits'), findsOneWidget);
  });

  testWidgets('the focus ring shows however focus arrives', (tester) async {
    await tester.pumpWidget(_app(const DsInput()));
    Decoration ring() => tester
        .widget<DecoratedBox>(find.byKey(DsInput.focusRingKey))
        .decoration;

    expect(ring(), isNot(isA<ShapeDecoration>()));
    // A tap, not the keyboard: a text field matches `:focus-visible` anyway.
    await tester.tap(find.byType(TextField));
    await tester.pump();
    expect(ring(), isA<ShapeDecoration>());
  });

  testWidgets('maxLength keeps at most that many characters', (tester) async {
    final TextEditingController controller = TextEditingController();
    addTearDown(controller.dispose);
    await tester.pumpWidget(
      _app(DsInput(controller: controller, maxLength: 5)),
    );
    await tester.tap(find.byType(TextField));
    await tester.pump();
    tester.testTextInput.enterText('hello world');
    await tester.pump();
    expect(controller.text, 'hello');
    expect(controller.text.length, 5);
  });

  testWidgets('maxLength draws no counter and keeps the height', (
    tester,
  ) async {
    await tester.pumpWidget(_app(const DsInput()));
    final double fieldHeight = tester.getSize(find.byType(TextField)).height;

    await tester.pumpWidget(_app(const DsInput(maxLength: 5)));
    await tester.enterText(find.byType(TextField), 'abc');
    await tester.pump();
    expect(find.textContaining('/5'), findsNothing);
    expect(tester.getSize(find.byType(TextField)).height, fieldHeight);
    expect(tester.getSize(find.byKey(DsInput.boxKey)).height, DsSize.s36);
  });

  testWidgets('without maxLength the value has no limit', (tester) async {
    final TextEditingController controller = TextEditingController();
    addTearDown(controller.dispose);
    await tester.pumpWidget(_app(DsInput(controller: controller)));
    expect(const DsInput().maxLength, isNull);
    final String long = 'a' * 500;
    await tester.tap(find.byType(TextField));
    await tester.pump();
    tester.testTextInput.enterText(long);
    await tester.pump();
    expect(controller.text, long);
  });
}
