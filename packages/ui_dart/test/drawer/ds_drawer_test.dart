// Hand-written. DsDrawer's API and behaviour; its style is checked by the
// generated ds_drawer_style_generated_test.dart.

import 'dart:convert';
import 'dart:io';

import 'package:ds_tokens/ds_tokens.dart';
import 'package:ds_ui/ds_ui.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';

const Key _contentKey = ValueKey<String>('content');
const Key _trailingKey = ValueKey<String>('trailing');

/// A drawer in a parent of the given size, aligned to the edge of its side.
Widget _app(Widget child, {double width = 600, double height = 500}) =>
    MaterialApp(
      theme: ThemeData(
        extensions: const <ThemeExtension<dynamic>>[DsColors.light],
      ),
      home: Scaffold(
        body: Center(
          child: SizedBox(
            width: width,
            height: height,
            child: Align(alignment: Alignment.bottomRight, child: child),
          ),
        ),
      ),
    );

DsDrawer _drawer(DsDrawerSide side) => DsDrawer(
  side: side,
  title: const Text('Share file'),
  description: const Text('Anyone with the link can view.'),
  child: const SizedBox(key: _contentKey, height: 40),
);

/// The `Drawer.Root` entry of Drawer.props.json, where `swipeDirection` is.
Map<String, dynamic> _rootProps() {
  final File file = File('../react/src/drawer/Drawer.props.json');
  final Map<String, dynamic> json =
      jsonDecode(file.readAsStringSync()) as Map<String, dynamic>;
  final Map<String, dynamic> components =
      json['components'] as Map<String, dynamic>;
  final Map<String, dynamic> root =
      components['Drawer.Root'] as Map<String, dynamic>;
  return root['props'] as Map<String, dynamic>;
}

/// Base UI's `swipeDirection` value for a side.
String _swipeDirection(DsDrawerSide side) => switch (side) {
  DsDrawerSide.right => 'right',
  DsDrawerSide.bottom => 'down',
};

void main() {
  group('the API mirrors Drawer.props.json', () {
    test("side defaults to Base UI's default swipe direction", () {
      final Map<String, dynamic> swipe =
          _rootProps()['swipeDirection'] as Map<String, dynamic>;
      const drawer = DsDrawer();
      expect(
        _swipeDirection(drawer.side),
        (swipe['default'] as String).replaceAll("'", ''),
      );
    });

    test(
      'title, description, trailing and content are absent unless given',
      () {
        const drawer = DsDrawer();
        expect(drawer.title, isNull);
        expect(drawer.description, isNull);
        expect(drawer.trailing, isNull);
        expect(drawer.child, isNull);
      },
    );

    test('the grabber is not drawn unless asked for', () {
      const drawer = DsDrawer();
      expect(drawer.showGrabber, isFalse);
    });
  });

  group('the grabber (ADR 0023)', () {
    testWidgets('is drawn first on the bottom side, centred, before the '
        'header', (tester) async {
      await tester.pumpWidget(
        _app(
          const DsDrawer(
            showGrabber: true,
            title: Text('Share file'),
            child: SizedBox(key: _contentKey, height: 40),
          ),
        ),
      );
      final Rect surface = tester.getRect(find.byKey(DsDrawer.surfaceKey));
      final Rect grabber = tester.getRect(find.byKey(DsDrawer.grabberKey));
      final Rect header = tester.getRect(find.byKey(DsDrawer.headerKey));
      expect(grabber.center.dx, moreOrLessEquals(surface.center.dx));
      // The popup's top padding above it and the popup's gap below it.
      expect(
        grabber.top - surface.top,
        moreOrLessEquals(DsSpacing.s12 + DsBorderWidth.b1),
      );
      expect(header.top - grabber.bottom, moreOrLessEquals(DsSpacing.s16));
    });

    testWidgets('is not drawn without showGrabber', (tester) async {
      await tester.pumpWidget(_app(_drawer(DsDrawerSide.bottom)));
      expect(find.byKey(DsDrawer.grabberKey), findsNothing);
    });

    testWidgets('is ignored on the right side', (tester) async {
      await tester.pumpWidget(
        _app(
          const DsDrawer(
            side: DsDrawerSide.right,
            showGrabber: true,
            title: Text('Edit details'),
          ),
        ),
      );
      expect(find.byKey(DsDrawer.grabberKey), findsNothing);
      // Nothing takes its place: the header starts at the padding.
      final Rect surface = tester.getRect(find.byKey(DsDrawer.surfaceKey));
      final Rect header = tester.getRect(find.byKey(DsDrawer.headerKey));
      expect(
        header.top - surface.top,
        moreOrLessEquals(DsSpacing.s24 + DsBorderWidth.b1),
      );
    });

    testWidgets('is excluded from semantics', (tester) async {
      await tester.pumpWidget(_app(const DsDrawer(showGrabber: true)));
      final ExcludeSemantics exclude = tester.widget<ExcludeSemantics>(
        find.ancestor(
          of: find.byKey(DsDrawer.grabberKey),
          matching: find.byType(ExcludeSemantics),
        ),
      );
      expect(exclude.excluding, isTrue);
    });

    testWidgets('takes no gesture', (tester) async {
      await tester.pumpWidget(_app(const DsDrawer(showGrabber: true)));
      expect(
        find.ancestor(
          of: find.byKey(DsDrawer.grabberKey),
          matching: find.byType(GestureDetector),
        ),
        findsNothing,
      );
    });
  });

  group('the header (ADR 0024)', () {
    DsDrawer withTrailing(DsDrawerSide side, {bool description = true}) =>
        DsDrawer(
          side: side,
          title: const Text('Ver mis edificios'),
          description: description ? const Text('Two lines of text.') : null,
          trailing: const Text('1 building', key: _trailingKey),
        );

    testWidgets('puts trailing at the end, centred on the texts', (
      tester,
    ) async {
      for (final DsDrawerSide side in DsDrawerSide.values) {
        await tester.pumpWidget(_app(withTrailing(side)));
        final Rect surface = tester.getRect(find.byKey(DsDrawer.surfaceKey));
        final Rect title = tester.getRect(find.text('Ver mis edificios'));
        final Rect description = tester.getRect(
          find.text('Two lines of text.'),
        );
        final Rect trailing = tester.getRect(find.byKey(_trailingKey));
        const double inset = DsSpacing.s24 + DsBorderWidth.b1;
        expect(
          surface.right - trailing.right,
          moreOrLessEquals(inset),
          reason: side.name,
        );
        expect(
          trailing.left - title.right,
          moreOrLessEquals(DsSpacing.s16),
          reason: side.name,
        );
        expect(
          trailing.center.dy,
          moreOrLessEquals((title.top + description.bottom) / 2),
          reason: side.name,
        );
      }
    });

    testWidgets('spaces the title and the description spacing.4 apart on '
        'both sides', (tester) async {
      for (final DsDrawerSide side in DsDrawerSide.values) {
        await tester.pumpWidget(_app(_drawer(side)));
        final Rect title = tester.getRect(find.text('Share file'));
        final Rect description = tester.getRect(
          find.text('Anyone with the link can view.'),
        );
        expect(
          description.top - title.bottom,
          moreOrLessEquals(DsSpacing.s4),
          reason: side.name,
        );
      }
    });

    testWidgets('with no trailing, the texts take the whole width', (
      tester,
    ) async {
      await tester.pumpWidget(_app(_drawer(DsDrawerSide.bottom)));
      final Rect surface = tester.getRect(find.byKey(DsDrawer.surfaceKey));
      final Rect title = tester.getRect(find.text('Share file'));
      const double inset = DsSpacing.s24 + DsBorderWidth.b1;
      expect(surface.right - title.right, moreOrLessEquals(inset));
    });

    testWidgets('ignores trailing without a title or a description', (
      tester,
    ) async {
      await tester.pumpWidget(
        _app(const DsDrawer(trailing: Text('1 building', key: _trailingKey))),
      );
      expect(find.byKey(_trailingKey), findsNothing);
      expect(find.byKey(DsDrawer.headerKey), findsNothing);
    });

    testWidgets('trailing is not part of the title', (tester) async {
      final SemanticsHandle handle = tester.ensureSemantics();
      await tester.pumpWidget(_app(withTrailing(DsDrawerSide.bottom)));
      expect(
        tester.getSemantics(find.text('Ver mis edificios')),
        isSemantics(label: 'Ver mis edificios', isHeader: true),
      );
      handle.dispose();
    });
  });

  testWidgets('the bottom drawer fills the width it is given', (tester) async {
    for (final double width in <double>[320, 700]) {
      await tester.pumpWidget(_app(_drawer(DsDrawerSide.bottom), width: width));
      expect(tester.getSize(find.byKey(DsDrawer.surfaceKey)).width, width);
    }
  });

  testWidgets('the right drawer is as tall as the height it is given', (
    tester,
  ) async {
    for (final double height in <double>[300, 560]) {
      await tester.pumpWidget(
        _app(_drawer(DsDrawerSide.right), height: height),
      );
      expect(tester.getSize(find.byKey(DsDrawer.surfaceKey)).height, height);
    }
  });

  testWidgets('the right drawer is never wider than its parent', (
    tester,
  ) async {
    await tester.pumpWidget(_app(_drawer(DsDrawerSide.right), width: 280));
    expect(tester.getSize(find.byKey(DsDrawer.surfaceKey)).width, 280);
    await tester.pumpWidget(_app(_drawer(DsDrawerSide.right), width: 600));
    expect(
      tester.getSize(find.byKey(DsDrawer.surfaceKey)).width,
      DsPanelWidth.xs,
    );
  });

  testWidgets('with no bounded height, the drawer takes its content height', (
    tester,
  ) async {
    for (final DsDrawerSide side in DsDrawerSide.values) {
      await tester.pumpWidget(
        MaterialApp(
          theme: ThemeData(
            extensions: const <ThemeExtension<dynamic>>[DsColors.light],
          ),
          home: Scaffold(body: SingleChildScrollView(child: _drawer(side))),
        ),
      );
      expect(tester.takeException(), isNull, reason: side.name);
      final Rect surface = tester.getRect(find.byKey(DsDrawer.surfaceKey));
      final Rect content = tester.getRect(find.byKey(_contentKey));
      // The content is the last child: the surface ends at its padding and
      // border below it.
      expect(
        surface.bottom - content.bottom,
        moreOrLessEquals(DsSpacing.s24 + DsBorderWidth.b1),
        reason: side.name,
      );
    }
  });

  testWidgets('every child but the grabber stretches across the surface', (
    tester,
  ) async {
    for (final DsDrawerSide side in DsDrawerSide.values) {
      await tester.pumpWidget(_app(_drawer(side)));
      final Rect surface = tester.getRect(find.byKey(DsDrawer.surfaceKey));
      final Rect content = tester.getRect(find.byKey(_contentKey));
      const double inset = DsSpacing.s24 + DsBorderWidth.b1;
      expect(content.left - surface.left, moreOrLessEquals(inset));
      expect(surface.right - content.right, moreOrLessEquals(inset));
    }
  });

  testWidgets('the children are drawn in order: title, description, content', (
    tester,
  ) async {
    await tester.pumpWidget(_app(_drawer(DsDrawerSide.bottom)));
    final double title = tester.getRect(find.text('Share file')).top;
    final double description = tester
        .getRect(find.text('Anyone with the link can view.'))
        .top;
    final double content = tester.getRect(find.byKey(_contentKey)).top;
    expect(title, lessThan(description));
    expect(description, lessThan(content));
  });

  testWidgets('the surface scopes a route and the title names it', (
    tester,
  ) async {
    final SemanticsHandle handle = tester.ensureSemantics();
    await tester.pumpWidget(_app(_drawer(DsDrawerSide.bottom)));
    expect(
      tester.getSemantics(find.byKey(DsDrawer.surfaceKey)),
      isSemantics(scopesRoute: true),
    );
    expect(
      tester.getSemantics(find.text('Share file')),
      isSemantics(label: 'Share file', isHeader: true, namesRoute: true),
    );
    handle.dispose();
  });
}
