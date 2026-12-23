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
    const double outlined = 2 * (DsSpacing.s12 + DsBorderWidth.b2);
    expect(
      tester.getSize(find.byKey(DsCard.surfaceKey)),
      const Size(100 + outlined, 40 + outlined),
    );
    expect(
      tester.getRect(find.byKey(_childKey)).topLeft -
          tester.getRect(find.byKey(DsCard.surfaceKey)).topLeft,
      const Offset(
        DsSpacing.s12 + DsBorderWidth.b2,
        DsSpacing.s12 + DsBorderWidth.b2,
      ),
    );

    await tester.pumpWidget(_app(_card(variant: DsCardVariant.elevated)));
    const double elevated = 2 * DsSpacing.s12;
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

  group('the parts', () {
    const Key leadingKey = ValueKey<String>('leading');
    const Key trailingKey = ValueKey<String>('trailing');
    const Key footerChildKey = ValueKey<String>('footer');

    Widget parts({double width = 480}) => SizedBox(
      width: width,
      child: const DsCard(
        leading: SizedBox(key: leadingKey, width: 24, height: 24),
        title: Text('Morning walk'),
        description: Text('Done today'),
        trailing: SizedBox(key: trailingKey, width: 40, height: 20),
        footer: SizedBox(key: footerChildKey, width: 80, height: 32),
        child: SizedBox(key: _childKey, height: 16),
      ),
    );

    test('React lists the same parts', () {
      final Map<String, dynamic> json = jsonDecode(
        File('../react/src/card/Card.props.json').readAsStringSync(),
      ) as Map<String, dynamic>;
      expect(
        (json['components'] as Map<String, dynamic>).keys,
        containsAll(<String>[
          'Card.Header',
          'Card.Title',
          'Card.Description',
          'Card.Footer',
        ]),
      );
    });

    testWidgets('the header is leading, the texts stacked, then trailing', (
      tester,
    ) async {
      await tester.pumpWidget(_app(parts()));
      final Rect surface = tester.getRect(find.byKey(DsCard.surfaceKey));
      const double inset = DsSpacing.s12 + DsBorderWidth.b2;
      final Rect leading = tester.getRect(find.byKey(leadingKey));
      final Rect title = tester.getRect(find.text('Morning walk'));
      final Rect description = tester.getRect(find.text('Done today'));
      final Rect trailing = tester.getRect(find.byKey(trailingKey));

      expect(leading.left - surface.left, moreOrLessEquals(inset));
      expect(title.left - leading.right, moreOrLessEquals(DsSpacing.s16));
      expect(description.left, moreOrLessEquals(title.left));
      expect(description.top, moreOrLessEquals(title.bottom));
      // The texts take the remaining width, so trailing sits at the end.
      expect(surface.right - trailing.right, moreOrLessEquals(inset));
      // Leading and trailing are centred on the texts.
      final Rect header = tester.getRect(find.byKey(DsCard.headerKey));
      expect(leading.center.dy, moreOrLessEquals(header.center.dy));
      expect(trailing.center.dy, moreOrLessEquals(header.center.dy));
    });

    testWidgets('header, child and footer are spacing.8 apart', (tester) async {
      await tester.pumpWidget(_app(parts()));
      final Rect header = tester.getRect(find.byKey(DsCard.headerKey));
      final Rect child = tester.getRect(find.byKey(_childKey));
      final Rect footer = tester.getRect(find.byKey(footerChildKey));
      final Rect surface = tester.getRect(find.byKey(DsCard.surfaceKey));
      const double inset = DsSpacing.s12 + DsBorderWidth.b2;

      expect(child.top - header.bottom, moreOrLessEquals(DsSpacing.s8));
      expect(footer.top - child.bottom, moreOrLessEquals(DsSpacing.s8));
      // The child stretches across the card; the footer sits at the end.
      expect(child.width, moreOrLessEquals(surface.width - 2 * inset));
      expect(surface.right - footer.right, moreOrLessEquals(inset));
      expect(surface.bottom - footer.bottom, moreOrLessEquals(inset));
    });

    testWidgets('the title and the description take their text styles', (
      tester,
    ) async {
      await tester.pumpWidget(_app(parts()));
      TextStyle styleOf(String text) => tester
          .widget<RichText>(
            find.descendant(
              of: find.text(text),
              matching: find.byType(RichText),
            ),
          )
          .text
          .style!;
      const DsColors c = DsColors.light;
      final TextStyle title = styleOf('Morning walk');
      expect(title.color, c.textDefault);
      expect(title.fontSize, DsFontSize.f18);
      expect(title.fontWeight, DsFontWeight.f700);
      expect(title.fontFamily, DsFontFamily.sans);
      expect(title.decoration, TextDecoration.none);
      expect(
        tester.getSize(find.text('Morning walk')).height,
        moreOrLessEquals(DsLineHeight.l24),
      );
      final TextStyle description = styleOf('Done today');
      expect(description.color, c.textMuted);
      expect(description.fontSize, DsFontSize.f14);
      expect(description.fontWeight, DsFontWeight.f400);
      expect(description.fontFamily, DsFontFamily.sans);
      expect(
        tester.getSize(find.text('Done today')).height,
        moreOrLessEquals(DsLineHeight.l20),
      );
    });

    testWidgets('every part is optional', (tester) async {
      await tester.pumpWidget(_app(const DsCard(title: Text('Only a title'))));
      expect(find.text('Only a title'), findsOneWidget);
      expect(find.byKey(DsCard.headerKey), findsOneWidget);
      expect(find.byKey(DsCard.footerKey), findsNothing);

      await tester.pumpWidget(
        _app(
          const SizedBox(
            width: 320,
            child: DsCard(
              description: Text('No title'),
              trailing: SizedBox(key: trailingKey, width: 40, height: 20),
            ),
          ),
        ),
      );
      final Rect surface = tester.getRect(find.byKey(DsCard.surfaceKey));
      const double inset = DsSpacing.s12 + DsBorderWidth.b2;
      // No leading item: the description starts at the padding, no gap.
      expect(
        tester.getRect(find.text('No title')).left - surface.left,
        moreOrLessEquals(inset),
      );
      expect(
        surface.right - tester.getRect(find.byKey(trailingKey)).right,
        moreOrLessEquals(inset),
      );

      await tester.pumpWidget(
        _app(
          const DsCard(
            footer: SizedBox(key: footerChildKey, width: 80, height: 32),
          ),
        ),
      );
      expect(find.byKey(DsCard.headerKey), findsNothing);
      expect(find.byKey(footerChildKey), findsOneWidget);
    });

    testWidgets('with parts it fills the width its parent gives', (
      tester,
    ) async {
      await tester.pumpWidget(
        _app(
          const SizedBox(
            width: 300,
            child: Align(
              alignment: Alignment.topLeft,
              child: DsCard(
                title: SizedBox(width: 100, height: 24),
                footer: SizedBox(width: 60, height: 32),
              ),
            ),
          ),
        ),
      );
      expect(tester.takeException(), isNull);
      expect(
        tester.getSize(find.byKey(DsCard.surfaceKey)).width,
        moreOrLessEquals(300),
      );
    });

    testWidgets('a child with no intrinsic size lays out under a title', (
      tester,
    ) async {
      await tester.pumpWidget(
        _app(
          SizedBox(
            width: 320,
            child: DsCard(
              title: const Text('List'),
              child: ListView(
                shrinkWrap: true,
                children: const <Widget>[
                  SizedBox(key: _childKey, height: 20),
                  SizedBox(height: 20),
                ],
              ),
            ),
          ),
        ),
      );
      expect(tester.takeException(), isNull);
      expect(find.byKey(_childKey), findsOneWidget);

      await tester.pumpWidget(
        _app(
          SizedBox(
            width: 320,
            child: DsCard(
              title: const Text('Layout'),
              child: LayoutBuilder(
                builder: (context, constraints) => SizedBox(
                  key: _childKey,
                  height: 20,
                  width: constraints.maxWidth,
                ),
              ),
            ),
          ),
        ),
      );
      expect(tester.takeException(), isNull);
      const double inset = DsSpacing.s12 + DsBorderWidth.b2;
      expect(
        tester.getSize(find.byKey(_childKey)).width,
        moreOrLessEquals(320 - 2 * inset),
      );
    });

    testWidgets('the parts add no semantics of their own', (tester) async {
      await tester.pumpWidget(_app(parts()));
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
    });
  });
}
