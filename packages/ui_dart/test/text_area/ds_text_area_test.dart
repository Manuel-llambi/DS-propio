// Hand-written. DsTextArea's API and behaviour; its style is checked by the
// generated ds_text_area_style_generated_test.dart.

import 'package:ds_tokens/ds_tokens.dart';
import 'package:ds_ui/ds_ui.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';

Widget _app(Widget child, {double width = 240}) => MaterialApp(
  theme: ThemeData(extensions: const <ThemeExtension<dynamic>>[DsColors.light]),
  home: Scaffold(
    body: Center(
      child: SizedBox(width: width, child: child),
    ),
  ),
);

void main() {
  testWidgets('typing calls onChanged with the value', (tester) async {
    final List<String> values = <String>[];
    await tester.pumpWidget(_app(DsTextArea(onChanged: values.add)));
    await tester.enterText(find.byType(TextField), 'hello');
    expect(values, <String>['hello']);
  });

  testWidgets('it takes several lines', (tester) async {
    final TextEditingController controller = TextEditingController();
    addTearDown(controller.dispose);
    await tester.pumpWidget(_app(DsTextArea(controller: controller)));
    final TextField field = tester.widget(find.byType(TextField));
    expect(field.keyboardType, TextInputType.multiline);
    expect(field.maxLines, isNull);
    await tester.enterText(find.byType(TextField), 'one\ntwo\nthree');
    expect(controller.text, 'one\ntwo\nthree');
  });

  testWidgets('disabled, it cannot be focused or edited', (tester) async {
    final TextEditingController controller = TextEditingController();
    addTearDown(controller.dispose);
    await tester.pumpWidget(
      _app(DsTextArea(controller: controller, enabled: false)),
    );
    final TextField field = tester.widget(find.byType(TextField));
    expect(field.enabled, isFalse);
    await tester.tap(find.byType(DsTextArea), warnIfMissed: false);
    await tester.pump();
    expect(tester.testTextInput.hasAnyClients, isFalse);
    expect(controller.text, isEmpty);
  });

  testWidgets('the placeholder shows while the value is empty', (tester) async {
    await tester.pumpWidget(_app(const DsTextArea(hintText: 'Add a note')));
    expect(find.text('Add a note'), findsOneWidget);
  });

  testWidgets('the focus ring shows however focus arrives', (tester) async {
    await tester.pumpWidget(_app(const DsTextArea()));
    Decoration ring() => tester
        .widget<DecoratedBox>(find.byKey(DsTextArea.focusRingKey))
        .decoration;

    expect(ring(), isNot(isA<ShapeDecoration>()));
    // A tap, not the keyboard: a text field matches `:focus-visible` anyway.
    await tester.tap(find.byType(TextField));
    await tester.pump();
    expect(ring(), isA<ShapeDecoration>());
  });

  testWidgets('it fills the width its parent gives it (ADR 0012, rule 9)', (
    tester,
  ) async {
    for (final double width in <double>[160, 480]) {
      await tester.pumpWidget(_app(const DsTextArea(), width: width));
      expect(tester.getSize(find.byKey(DsTextArea.boxKey)).width, width);
    }
  });

  testWidgets('the box does not grow; longer text scrolls inside it', (
    tester,
  ) async {
    final TextEditingController controller = TextEditingController();
    addTearDown(controller.dispose);
    await tester.pumpWidget(_app(DsTextArea(controller: controller)));
    await tester.tap(find.byType(TextField));
    await tester.pump();
    tester.testTextInput.enterText(List<String>.filled(12, 'line').join('\n'));
    await tester.pumpAndSettle();
    expect(tester.getSize(find.byKey(DsTextArea.boxKey)).height, DsSize.s80);
    final ScrollableState scrollable = tester.state<ScrollableState>(
      find.descendant(
        of: find.byType(DsTextArea),
        matching: find.byType(Scrollable),
      ),
    );
    // The caret is on the last line, so the text has scrolled to show it.
    expect(scrollable.position.maxScrollExtent, greaterThan(0));
    expect(scrollable.position.pixels, greaterThan(0));
  });

  testWidgets('maxLength keeps at most that many characters', (tester) async {
    final TextEditingController controller = TextEditingController();
    addTearDown(controller.dispose);
    await tester.pumpWidget(
      _app(DsTextArea(controller: controller, maxLength: 5)),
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
    await tester.pumpWidget(_app(const DsTextArea()));
    final double fieldHeight = tester.getSize(find.byType(TextField)).height;

    await tester.pumpWidget(_app(const DsTextArea(maxLength: 5)));
    await tester.enterText(find.byType(TextField), 'abc');
    await tester.pump();
    expect(find.textContaining('/5'), findsNothing);
    expect(tester.getSize(find.byType(TextField)).height, fieldHeight);
    expect(tester.getSize(find.byKey(DsTextArea.boxKey)).height, DsSize.s80);
  });

  testWidgets('without maxLength the value has no limit', (tester) async {
    final TextEditingController controller = TextEditingController();
    addTearDown(controller.dispose);
    await tester.pumpWidget(_app(DsTextArea(controller: controller)));
    expect(const DsTextArea().maxLength, isNull);
    final String long = 'a' * 500;
    await tester.tap(find.byType(TextField));
    await tester.pump();
    tester.testTextInput.enterText(long);
    await tester.pump();
    expect(controller.text, long);
  });
}
