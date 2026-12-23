// Hand-written. DsBadge's API and behaviour; its style is checked by the
// generated ds_badge_style_generated_test.dart.

import 'dart:convert';
import 'dart:io';

import 'package:ds_tokens/ds_tokens.dart';
import 'package:ds_ui/ds_ui.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';

const Key _iconKey = ValueKey<String>('icon');

Widget _app(Widget child) => MaterialApp(
  theme: ThemeData(extensions: const <ThemeExtension<dynamic>>[DsColors.light]),
  home: Scaffold(body: Center(child: child)),
);

/// The `Badge` entry of Badge.props.json, the API this widget mirrors.
Map<String, dynamic> _reactProps() {
  final File file = File('../react/src/badge/Badge.props.json');
  final Map<String, dynamic> json =
      jsonDecode(file.readAsStringSync()) as Map<String, dynamic>;
  final Map<String, dynamic> components =
      json['components'] as Map<String, dynamic>;
  final Map<String, dynamic> badge =
      components['Badge'] as Map<String, dynamic>;
  return badge['props'] as Map<String, dynamic>;
}

void main() {
  group('the API mirrors Badge.props.json', () {
    test('icon is an optional prop of our own', () {
      final Map<String, dynamic> icon =
          _reactProps()['icon'] as Map<String, dynamic>;
      expect(icon['required'], isFalse);
      expect(icon['origin'], 'ds');
      expect(const DsBadge(child: Text('Floor 3')).icon, isNull);
    });

    test('there is no other prop of our own: one appearance, no axis', () {
      final List<String> own = <String>[
        for (final MapEntry<String, dynamic> e in _reactProps().entries)
          if ((e.value as Map<String, dynamic>)['origin'] == 'ds') e.key,
      ];
      expect(own, <String>['icon']);
    });
  });

  testWidgets('it renders its child', (tester) async {
    await tester.pumpWidget(_app(const DsBadge(child: Text('Floor 3'))));
    expect(
      find.descendant(of: find.byType(DsBadge), matching: find.text('Floor 3')),
      findsOneWidget,
    );
  });

  testWidgets('without an icon, only the text is drawn', (tester) async {
    await tester.pumpWidget(_app(const DsBadge(child: Text('Floor 3'))));
    expect(find.byKey(DsBadge.iconKey), findsNothing);
    expect(find.byType(Icon), findsNothing);
  });

  testWidgets('the icon renders before the text, at size.16', (tester) async {
    await tester.pumpWidget(
      _app(
        const DsBadge(
          icon: Icon(Icons.home, key: _iconKey),
          child: Text('Floor 3'),
        ),
      ),
    );
    expect(find.byKey(_iconKey), findsOneWidget);
    expect(
      tester.getRect(find.byKey(DsBadge.iconKey)).right + DsSpacing.s6,
      moreOrLessEquals(tester.getRect(find.byKey(DsBadge.labelKey)).left),
    );
    expect(
      tester.getSize(find.byKey(_iconKey)),
      const Size(DsSize.s16, DsSize.s16),
    );
  });

  testWidgets('the icon is hidden from assistive technology', (tester) async {
    final SemanticsHandle handle = tester.ensureSemantics();
    await tester.pumpWidget(
      _app(
        const DsBadge(
          icon: Icon(Icons.home, semanticLabel: 'Home'),
          child: Text('Floor 3'),
        ),
      ),
    );
    expect(find.bySemanticsLabel('Home'), findsNothing);
    expect(find.bySemanticsLabel('Floor 3'), findsOneWidget);
    handle.dispose();
  });

  testWidgets('it sizes to its content plus the padding', (tester) async {
    // An inline-flex box: content + padding, with no border.
    await tester.pumpWidget(
      _app(
        const DsBadge(
          icon: SizedBox(width: 10, height: 10),
          child: SizedBox(width: 50, height: 20),
        ),
      ),
    );
    expect(
      tester.getSize(find.byKey(DsBadge.surfaceKey)),
      const Size(
        2 * DsSpacing.s12 + DsSize.s16 + DsSpacing.s6 + 50,
        2 * DsSpacing.s4 + 20,
      ),
    );
  });

  testWidgets('the text stays on one line', (tester) async {
    await tester.pumpWidget(
      _app(const DsBadge(child: Text('A badge with a longer label'))),
    );
    final RichText text = tester.widget<RichText>(
      find.descendant(
        of: find.byKey(DsBadge.labelKey),
        matching: find.byType(RichText),
      ),
    );
    expect(text.softWrap, isFalse);
    expect(
      tester.getSize(find.byKey(DsBadge.labelKey)).height,
      moreOrLessEquals(DsLineHeight.l20),
    );
  });

  testWidgets('it is not interactive and announces nothing', (tester) async {
    final SemanticsHandle handle = tester.ensureSemantics();
    await tester.pumpWidget(_app(const DsBadge(child: Text('Floor 3'))));
    expect(
      find.descendant(
        of: find.byType(DsBadge),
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
    // No live region and no label of its own: the only label is the text's.
    expect(
      tester.getSemantics(find.text('Floor 3')),
      isSemantics(label: 'Floor 3', isLiveRegion: false),
    );
    handle.dispose();
  });
}
