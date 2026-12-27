// Hand-written. DsMeter's API and behaviour; its style is checked by the
// generated ds_meter_style_generated_test.dart.

import 'dart:convert';
import 'dart:io';

import 'package:ds_tokens/ds_tokens.dart';
import 'package:ds_ui/ds_ui.dart';
import 'package:flutter/rendering.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';

Widget _app(Widget child, {TextDirection direction = TextDirection.ltr}) =>
    MaterialApp(
      theme: ThemeData(
        extensions: const <ThemeExtension<dynamic>>[DsColors.light],
      ),
      home: Scaffold(
        body: Center(
          child: Directionality(
            textDirection: direction,
            child: SizedBox(width: 320, child: child),
          ),
        ),
      ),
    );

/// The `Meter.Root` entry of Meter.props.json, the API this widget mirrors.
Map<String, dynamic> _reactProps() {
  final File file = File('../react/src/meter/Meter.props.json');
  final Map<String, dynamic> json =
      jsonDecode(file.readAsStringSync()) as Map<String, dynamic>;
  final Map<String, dynamic> components =
      json['components'] as Map<String, dynamic>;
  final Map<String, dynamic> root =
      components['Meter.Root'] as Map<String, dynamic>;
  return root['props'] as Map<String, dynamic>;
}

Rect _rect(WidgetTester tester, Key key) => tester.getRect(find.byKey(key));

void main() {
  group('the API mirrors Meter.props.json', () {
    final Map<String, dynamic> props = _reactProps();

    test('has no own prop, as Meter.Root has none', () {
      final Iterable<String> own = props.entries
          .where((e) => (e.value as Map<String, dynamic>)['origin'] == 'ds')
          .map((e) => e.key);
      expect(own, isEmpty);
    });

    test('min and max default as Base UI defaults them', () {
      const DsMeter meter = DsMeter(value: 0);
      expect(
        '${meter.min.toInt()}',
        '${(props['min'] as Map<String, dynamic>)['default']}',
      );
      expect(
        '${meter.max.toInt()}',
        '${(props['max'] as Map<String, dynamic>)['default']}',
      );
    });
  });

  group('the indicator', () {
    testWidgets('is always brand.default, whatever the value', (tester) async {
      for (final double value in <double>[10, 68, 95]) {
        await tester.pumpWidget(_app(DsMeter(value: value)));
        final Decoration decoration = tester
            .widget<DecoratedBox>(find.byKey(DsMeter.indicatorKey))
            .decoration;
        expect(
          (decoration as BoxDecoration).color,
          DsColors.light.brandDefault,
        );
      }
    });

    testWidgets('fills the share of the track the value takes', (tester) async {
      await tester.pumpWidget(_app(const DsMeter(value: 25)));
      final Rect track = _rect(tester, DsMeter.trackKey);
      final Rect indicator = _rect(tester, DsMeter.indicatorKey);
      expect(indicator.width, moreOrLessEquals(track.width * 0.25));
      expect(indicator.left, moreOrLessEquals(track.left));
    });

    testWidgets('reads the value against min and max', (tester) async {
      await tester.pumpWidget(_app(const DsMeter(value: 3, min: 1, max: 5)));
      final Rect track = _rect(tester, DsMeter.trackKey);
      expect(
        _rect(tester, DsMeter.indicatorKey).width,
        moreOrLessEquals(track.width * 0.5),
      );
    });

    testWidgets('is clamped to the range', (tester) async {
      await tester.pumpWidget(_app(const DsMeter(value: 140)));
      final Rect track = _rect(tester, DsMeter.trackKey);
      expect(
        _rect(tester, DsMeter.indicatorKey).width,
        moreOrLessEquals(track.width),
      );
      await tester.pumpWidget(_app(const DsMeter(value: -10)));
      expect(_rect(tester, DsMeter.indicatorKey).width, 0);
    });

    testWidgets('is empty for a range of no width', (tester) async {
      await tester.pumpWidget(_app(const DsMeter(value: 5, min: 5, max: 5)));
      expect(_rect(tester, DsMeter.indicatorKey).width, 0);
    });

    testWidgets('is as tall as the track (height: 100%)', (tester) async {
      await tester.pumpWidget(_app(const DsMeter(value: 50)));
      expect(
        _rect(tester, DsMeter.indicatorKey).height,
        _rect(tester, DsMeter.trackKey).height,
      );
    });

    testWidgets('starts at the inline start', (tester) async {
      await tester.pumpWidget(
        _app(const DsMeter(value: 25), direction: TextDirection.rtl),
      );
      expect(
        _rect(tester, DsMeter.indicatorKey).right,
        moreOrLessEquals(_rect(tester, DsMeter.trackKey).right),
      );
    });
  });

  group('the layout', () {
    testWidgets('fills the width it is given', (tester) async {
      await tester.pumpWidget(_app(const DsMeter(value: 50)));
      expect(_rect(tester, DsMeter.trackKey).width, 320);
    });

    testWidgets('without a label or a value, it is only the track', (
      tester,
    ) async {
      await tester.pumpWidget(_app(const DsMeter(value: 50)));
      expect(find.byKey(DsMeter.labelKey), findsNothing);
      expect(find.byKey(DsMeter.valueKey), findsNothing);
      expect(tester.getSize(find.byKey(DsMeter.rootKey)).height, DsSize.s8);
    });

    testWidgets('the label sits at the start and the value at the end', (
      tester,
    ) async {
      await tester.pumpWidget(
        _app(const DsMeter(value: 32, label: Text('Storage'), showValue: true)),
      );
      final Rect track = _rect(tester, DsMeter.trackKey);
      expect(_rect(tester, DsMeter.labelKey).left, track.left);
      expect(_rect(tester, DsMeter.valueKey).right, track.right);
    });

    testWidgets('the value alone still sits at the end', (tester) async {
      await tester.pumpWidget(_app(const DsMeter(value: 32, showValue: true)));
      expect(
        _rect(tester, DsMeter.valueKey).right,
        _rect(tester, DsMeter.trackKey).right,
      );
    });
  });

  group('the value text', () {
    testWidgets('defaults to the share rounded to a whole percent', (
      tester,
    ) async {
      await tester.pumpWidget(
        _app(const DsMeter(value: 1, max: 3, showValue: true)),
      );
      expect(find.text('33%'), findsOneWidget);
    });

    testWidgets('is the valueText when one is given', (tester) async {
      await tester.pumpWidget(
        _app(
          const DsMeter(value: 3, max: 7, showValue: true, valueText: '3/7'),
        ),
      );
      expect(find.text('3/7'), findsOneWidget);
    });
  });

  group('semantics', () {
    testWidgets('one node named by the label, with the value and the range', (
      tester,
    ) async {
      final SemanticsHandle handle = tester.ensureSemantics();
      await tester.pumpWidget(
        _app(const DsMeter(value: 68, label: Text('Storage'), showValue: true)),
      );
      final SemanticsNode node = tester.getSemantics(
        find.byKey(DsMeter.rootKey),
      );
      final SemanticsData data = node.getSemanticsData();
      // The value part is hidden, so the label is the only text in the name.
      expect(data.label, 'Storage');
      expect(data.value, '68%');
      expect(data.minValue, '0');
      expect(data.maxValue, '100');
      handle.dispose();
    });

    testWidgets('announces the valueText when one is given', (tester) async {
      final SemanticsHandle handle = tester.ensureSemantics();
      await tester.pumpWidget(
        _app(
          const DsMeter(
            value: 3,
            max: 7,
            label: Text('Days'),
            valueText: '3 of 7 days',
          ),
        ),
      );
      final SemanticsData data = tester
          .getSemantics(find.byKey(DsMeter.rootKey))
          .getSemanticsData();
      expect(data.value, '3 of 7 days');
      expect(data.maxValue, '7');
      handle.dispose();
    });
  });
}
