// Hand-written. DsToast's API and behaviour; its style is checked by the
// generated ds_toast_style_generated_test.dart.

import 'dart:convert';
import 'dart:io';

import 'package:ds_tokens/ds_tokens.dart';
import 'package:ds_ui/ds_ui.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';

const Key _iconKey = ValueKey<String>('icon');
const Key _firstKey = ValueKey<String>('first');
const Key _secondKey = ValueKey<String>('second');

Widget _app(Widget child, {double width = 400}) => MaterialApp(
  theme: ThemeData(extensions: const <ThemeExtension<dynamic>>[DsColors.light]),
  home: Scaffold(
    body: Center(
      child: SizedBox(width: width, child: child),
    ),
  ),
);

/// The `Toast.Root` entry of Toast.props.json, the API this widget mirrors.
Map<String, dynamic> _reactProps() {
  final File file = File('../react/src/toast/Toast.props.json');
  final Map<String, dynamic> json =
      jsonDecode(file.readAsStringSync()) as Map<String, dynamic>;
  final Map<String, dynamic> components =
      json['components'] as Map<String, dynamic>;
  final Map<String, dynamic> root =
      components['Toast.Root'] as Map<String, dynamic>;
  return root['props'] as Map<String, dynamic>;
}

/// `"default" | "card"` -> [default, card].
List<String> _union(String type) =>
    type.split('|').map((s) => s.trim().replaceAll('"', '')).toList();

/// The React value of an appearance: `defaultAppearance` is `default`, a
/// reserved word in Dart (see the README).
String _reactName(DsToastAppearance a) =>
    a == DsToastAppearance.defaultAppearance ? 'default' : a.name;

Widget _plot({
  DsToastAppearance appearance = DsToastAppearance.card,
  List<Widget>? actions,
}) => DsToast(
  appearance: appearance,
  icon: const Icon(Icons.info_outline, key: _iconKey),
  title: 'Choose your plot',
  description: 'Pick a spot on the map to start building.',
  actions:
      actions ??
      <Widget>[
        DsButton(
          key: _firstKey,
          variant: DsButtonVariant.outline,
          onPressed: () {},
          child: const Text('Later'),
        ),
        DsButton(
          key: _secondKey,
          onPressed: () {},
          child: const Text('Choose'),
        ),
      ],
);

void main() {
  group('the API mirrors Toast.props.json', () {
    test('appearance has the same values and default', () {
      final Map<String, dynamic> appearance =
          _reactProps()['appearance'] as Map<String, dynamic>;
      expect(
        DsToastAppearance.values.map(_reactName),
        _union(appearance['type'] as String),
      );
      const toast = DsToast(title: 'Title');
      expect(
        _reactName(toast.appearance),
        (appearance['default'] as String).replaceAll("'", ''),
      );
    });

    test('type is neutral unless given, as a toast with no type', () {
      const toast = DsToast(title: 'Title');
      expect(toast.type, DsToastType.neutral);
      expect(toast.actions, isEmpty);
      expect(toast.description, isNull);
      expect(toast.icon, isNull);
    });
  });

  testWidgets('the type changes only the colour of the icon', (tester) async {
    const DsColors c = DsColors.light;
    final Map<DsToastType, Color> colours = <DsToastType, Color>{
      DsToastType.neutral: c.textDefault,
      DsToastType.success: c.successText,
      DsToastType.warning: c.warningText,
      DsToastType.danger: c.dangerText,
    };
    for (final DsToastType type in DsToastType.values) {
      await tester.pumpWidget(
        _app(
          DsToast(
            type: type,
            icon: const Icon(Icons.info_outline, key: _iconKey),
            title: 'Title',
          ),
        ),
      );
      final RichText glyph = tester.widget<RichText>(
        find.descendant(
          of: find.byKey(_iconKey),
          matching: find.byType(RichText),
        ),
      );
      expect(glyph.text.style!.color, colours[type], reason: type.name);
      final BoxDecoration surface =
          tester.widget<DecoratedBox>(find.byKey(DsToast.surfaceKey)).decoration
              as BoxDecoration;
      expect(surface.color, c.surfaceOverlay, reason: type.name);
    }
  });

  testWidgets('it fills the width it is given', (tester) async {
    for (final double width in <double>[280, 520]) {
      for (final DsToastAppearance appearance in DsToastAppearance.values) {
        await tester.pumpWidget(
          _app(
            _plot(appearance: appearance, actions: []),
            width: width,
          ),
        );
        expect(tester.getSize(find.byKey(DsToast.surfaceKey)).width, width);
      }
    }
  });

  testWidgets('the card lays its actions in a second row, in equal halves', (
    tester,
  ) async {
    await tester.pumpWidget(_app(_plot()));
    final Rect first = tester.getRect(find.byKey(_firstKey));
    final Rect second = tester.getRect(find.byKey(_secondKey));
    final Rect content = tester.getRect(find.byKey(DsToast.contentKey));
    final Rect icon = tester.getRect(find.byKey(DsToast.iconSlotKey));
    expect(first.width, moreOrLessEquals(second.width));
    expect(first.top, second.top);
    expect(second.left - first.right, moreOrLessEquals(DsSpacing.s12));
    // Below the icon and the text, across the width of the toast.
    expect(first.top, greaterThan(content.bottom));
    expect(first.top, greaterThan(icon.bottom));
    final Rect surface = tester.getRect(find.byKey(DsToast.surfaceKey));
    expect(first.left - surface.left, moreOrLessEquals(DsSpacing.s20));
    expect(surface.right - second.right, moreOrLessEquals(DsSpacing.s20));
  });

  testWidgets('a card without actions has no second row', (tester) async {
    await tester.pumpWidget(_app(_plot(actions: [])));
    expect(find.byKey(DsToast.actionsKey), findsNothing);
    final Rect surface = tester.getRect(find.byKey(DsToast.surfaceKey));
    final Rect icon = tester.getRect(find.byKey(DsToast.iconBoxKey));
    final Rect content = tester.getRect(find.byKey(DsToast.contentKey));
    expect(icon.size, const Size.square(DsSize.s48));
    // The surface ends at its padding below the taller of the icon and text.
    final double line = icon.bottom > content.bottom
        ? icon.bottom
        : content.bottom;
    expect(surface.bottom - line, moreOrLessEquals(DsSpacing.s20));
    // The icon is centred on the text in the card.
    expect(icon.center.dy, moreOrLessEquals(content.center.dy));
  });

  testWidgets('the default toast puts its action below the description', (
    tester,
  ) async {
    await tester.pumpWidget(
      _app(
        DsToast(
          title: 'Saved',
          description: 'Your plot is ready.',
          actions: <Widget>[
            DsButton(
              key: _firstKey,
              variant: DsButtonVariant.outline,
              size: DsButtonSize.sm,
              onPressed: () {},
              child: const Text('Undo'),
            ),
          ],
        ),
      ),
    );
    final Rect description = tester.getRect(find.text('Your plot is ready.'));
    final Rect action = tester.getRect(find.byKey(_firstKey));
    // The content's gap and the action's own margin: 4 + 8.
    expect(
      action.top - description.bottom,
      moreOrLessEquals(DsSpacing.s4 + DsSpacing.s8),
    );
    expect(action.left, description.left);
  });

  testWidgets('the default toast holds at most one action', (tester) async {
    await tester.pumpWidget(
      _app(
        const DsToast(
          title: 'Title',
          actions: <Widget>[SizedBox(), SizedBox()],
        ),
      ),
    );
    expect(tester.takeException(), isAssertionError);
    await tester.pumpWidget(
      _app(
        const DsToast(
          title: 'Title',
          appearance: DsToastAppearance.card,
          actions: <Widget>[SizedBox(), SizedBox()],
        ),
      ),
    );
    expect(tester.takeException(), isNull);
  });

  testWidgets('the actions are pressed like any button', (tester) async {
    int pressed = 0;
    await tester.pumpWidget(
      _app(
        _plot(
          actions: <Widget>[
            DsButton(
              key: _firstKey,
              onPressed: () => pressed++,
              child: const Text('Choose'),
            ),
          ],
        ),
      ),
    );
    await tester.tap(find.byKey(_firstKey));
    expect(pressed, 1);
  });

  testWidgets('it is announced as a live region; the icon is hidden', (
    tester,
  ) async {
    final SemanticsHandle handle = tester.ensureSemantics();
    await tester.pumpWidget(_app(_plot(actions: [])));
    expect(
      tester.getSemantics(find.byType(DsToast)),
      isSemantics(isLiveRegion: true),
    );
    expect(
      tester.getSemantics(find.byType(DsToast)).label,
      contains('Choose your plot'),
    );
    // Decorative, as `aria-hidden` on the web: the type is not read out.
    expect(
      find.ancestor(
        of: find.byKey(_iconKey),
        matching: find.byType(ExcludeSemantics),
      ),
      findsOneWidget,
    );
    handle.dispose();
  });
}
