// Hand-written. DsCard's API and behaviour; its style is checked by the
// generated ds_card_style_generated_test.dart.

import 'dart:convert';
import 'dart:io';

import 'package:ds_tokens/ds_tokens.dart';
import 'package:ds_ui/ds_ui.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';

const Key _childKey = ValueKey<String>('child');

Widget _app(Widget child) => MaterialApp(
  theme: ThemeData(extensions: const <ThemeExtension<dynamic>>[DsColors.light]),
  home: Scaffold(body: Center(child: child)),
);

/// The `Card` entry of Card.props.json, the API this widget mirrors.
Map<String, dynamic> _reactProps() {
  final File file = File('../react/src/card/Card.props.json');
  final Map<String, dynamic> json =
      jsonDecode(file.readAsStringSync()) as Map<String, dynamic>;
  final Map<String, dynamic> components =
      json['components'] as Map<String, dynamic>;
  final Map<String, dynamic> card = components['Card'] as Map<String, dynamic>;
  return card['props'] as Map<String, dynamic>;
}

/// `"outlined" | "elevated"` -> [outlined, elevated].
List<String> _union(String type) =>
    type.split('|').map((s) => s.trim().replaceAll('"', '')).toList();

String _default(Map<String, dynamic> prop) =>
    (prop['default'] as String).replaceAll("'", '');

BoxDecoration _surface(WidgetTester tester) =>
    tester.widget<DecoratedBox>(find.byKey(DsCard.surfaceKey)).decoration
        as BoxDecoration;

BorderSide _border(WidgetTester tester) =>
    (_surface(tester).border! as Border).top;

Widget _card({
  DsCardVariant variant = DsCardVariant.outlined,
  DsCardTone tone = DsCardTone.neutral,
}) => DsCard(
  variant: variant,
  tone: tone,
  child: const SizedBox(key: _childKey, width: 100, height: 40),
);

void main() {
  group('the API mirrors Card.props.json', () {
    test('variant has the same values and default', () {
      final Map<String, dynamic> variant =
          _reactProps()['variant'] as Map<String, dynamic>;
      expect(
        DsCardVariant.values.map((v) => v.name),
        _union(variant['type'] as String),
      );
      const card = DsCard(child: SizedBox());
      expect(card.variant.name, _default(variant));
    });

    test('tone has the same values and default', () {
      final Map<String, dynamic> tone =
          _reactProps()['tone'] as Map<String, dynamic>;
      expect(
        DsCardTone.values.map((v) => v.name),
        _union(tone['type'] as String),
      );
      const card = DsCard(child: SizedBox());
      expect(card.tone.name, _default(tone));
    });
  });

  testWidgets('it renders its child', (tester) async {
    await tester.pumpWidget(_app(const DsCard(child: Text('Morning walk'))));
    expect(find.text('Morning walk'), findsOneWidget);
    expect(
      find.descendant(
        of: find.byType(DsCard),
        matching: find.text('Morning walk'),
      ),
      findsOneWidget,
    );
  });

  testWidgets('by default it is outlined with the neutral border', (
    tester,
  ) async {
    await tester.pumpWidget(_app(const DsCard(child: SizedBox())));
    const DsColors c = DsColors.light;
    final BoxDecoration surface = _surface(tester);
    expect(surface.color, c.surfaceDefault);
    expect(surface.boxShadow, isNull);
    expect(_border(tester).color, c.borderDefault);
    expect(_border(tester).width, DsBorderWidth.b2);
    expect(_border(tester).style, BorderStyle.solid);
  });

  testWidgets('outlined with the success tone draws success.default', (
    tester,
  ) async {
    await tester.pumpWidget(_app(_card(tone: DsCardTone.success)));
    expect(_border(tester).color, DsColors.light.successDefault);
    expect(_border(tester).width, DsBorderWidth.b2);
    expect(_surface(tester).boxShadow, isNull);
  });

  testWidgets('elevated draws the shadow and no border', (tester) async {
    await tester.pumpWidget(_app(_card(variant: DsCardVariant.elevated)));
    final BoxDecoration surface = _surface(tester);
    expect(surface.boxShadow, DsShadow.md);
    expect(surface.color, DsColors.light.surfaceDefault);
    expect(_border(tester), BorderSide.none);
  });

  testWidgets('the tone is ignored when elevated', (tester) async {
    await tester.pumpWidget(_app(_card(variant: DsCardVariant.elevated)));
    final BoxDecoration neutral = _surface(tester);
    final Size neutralSize = tester.getSize(find.byKey(DsCard.surfaceKey));
    await tester.pumpWidget(
      _app(_card(variant: DsCardVariant.elevated, tone: DsCardTone.success)),
    );
    expect(_surface(tester), neutral);
    expect(tester.getSize(find.byKey(DsCard.surfaceKey)), neutralSize);
  });

  testWidgets('it sizes to its child, the padding and the border', (
    tester,
  ) async {
    // An unsized CSS `border-box`: content + padding + border.
    await tester.pumpWidget(_app(_card()));
    const double outlined = 2 * (DsSpacing.s16 + DsBorderWidth.b2);
    expect(
      tester.getSize(find.byKey(DsCard.surfaceKey)),
      const Size(100 + outlined, 40 + outlined),
    );
    expect(
      tester.getRect(find.byKey(_childKey)).topLeft -
          tester.getRect(find.byKey(DsCard.surfaceKey)).topLeft,
      const Offset(
        DsSpacing.s16 + DsBorderWidth.b2,
        DsSpacing.s16 + DsBorderWidth.b2,
      ),
    );

    await tester.pumpWidget(_app(_card(variant: DsCardVariant.elevated)));
    const double elevated = 2 * DsSpacing.s16;
    expect(
      tester.getSize(find.byKey(DsCard.surfaceKey)),
      const Size(100 + elevated, 40 + elevated),
    );
  });

  testWidgets('it is not interactive and adds no semantics of its own', (
    tester,
  ) async {
    final SemanticsHandle handle = tester.ensureSemantics();
    await tester.pumpWidget(
      _app(const DsCard(tone: DsCardTone.success, child: Text('Done'))),
    );
    expect(
      find.descendant(
        of: find.byType(DsCard),
        matching: find.byWidgetPredicate(
          (w) =>
              w is GestureDetector ||
              w is InkWell ||
              w is Focus ||
              w is Semantics,
        ),
      ),
      findsNothing,
    );
    // The tone announces nothing: the only label is the content's.
    expect(tester.getSemantics(find.text('Done')).label, 'Done');
    handle.dispose();
  });
}
