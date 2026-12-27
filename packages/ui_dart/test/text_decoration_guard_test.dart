// Hand-written. ADR 0015, rule 10: the text a widget draws never shows the
// decoration of an ancestor's DefaultTextStyle, as a React component never
// shows an ancestor's underline on the web.
//
// Outside a Material (a bare Stack, an Overlay), the ambient DefaultTextStyle
// is the fallback MaterialApp gives WidgetsApp: a double yellow underline.
// Each widget is pumped there, with no Material between it and that fallback
// (the app's own case), and every piece of
// text it renders must have no decoration. A widget folder under lib/src/ with
// no entry here fails the guard, so the next widget is covered from day one.

import 'dart:io';

import 'package:ds_tokens/ds_tokens.dart';
import 'package:ds_ui/ds_ui.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';

/// One way to render a widget for the guard.
class _Case {
  const _Case(this.name, this.build, {this.needsMaterial = false});

  final String name;
  final Widget Function() build;

  /// Material's TextField asserts a Material ancestor. For those widgets the
  /// host adds a transparent Material that keeps the fallback style, so the
  /// ambient text style is still the underlined one.
  final bool needsMaterial;
}

void _noop() {}

/// Every widget folder under lib/src/, with the cases that render its text.
final Map<String, List<_Case>> _cases = <String, List<_Case>>{
  'badge': <_Case>[
    _Case('text only', () => const DsBadge(child: Text('Floor 3'))),
    _Case(
      'with an icon',
      () => const DsBadge(icon: Icon(Icons.home), child: Text('Floor 3')),
    ),
  ],
  'button': <_Case>[
    _Case(
      'enabled',
      () => const DsButton(onPressed: _noop, child: Text('Save')),
    ),
    _Case(
      'disabled, with an icon',
      () => const DsButton(
        onPressed: null,
        icon: Icon(Icons.add),
        child: Text('Save'),
      ),
    ),
  ],
  'card': <_Case>[
    _Case('outlined', () => const DsCard(child: Text('Morning walk'))),
    _Case(
      'elevated',
      () => const DsCard(
        variant: DsCardVariant.elevated,
        child: Text('Morning walk'),
      ),
    ),
    _Case(
      'with parts',
      () => const DsCard(
        // Short texts: outside a Material the ambient style is 48 px.
        leading: Text('A'),
        title: Text('Walk'),
        description: Text('Daily'),
        trailing: Text('B'),
        footer: Text('C'),
        child: Text('D'),
      ),
    ),
  ],
  // DsCheckbox draws no text of its own: the label is the app's, as on the
  // web. The icon glyph of a checked or indeterminate box is the only text
  // it renders.
  'checkbox': <_Case>[
    _Case('checked', () => DsCheckbox(value: true, onChanged: (_) {})),
    _Case(
      'indeterminate',
      () => DsCheckbox(value: false, indeterminate: true, onChanged: (_) {}),
    ),
  ],
  'checkbox_chip': <_Case>[
    _Case(
      'unchecked',
      () => DsCheckboxChip(
        value: false,
        onChanged: (_) {},
        child: const Text('Pending'),
      ),
    ),
    _Case(
      'checked',
      () => DsCheckboxChip(
        value: true,
        onChanged: (_) {},
        child: const Text('Pending'),
      ),
    ),
    _Case(
      'disabled',
      () => const DsCheckboxChip(
        value: false,
        onChanged: null,
        child: Text('Pending'),
      ),
    ),
  ],
  'drawer': <_Case>[
    _Case(
      'bottom, with a title, a description and content',
      () => const DsDrawer(
        title: Text('Share file'),
        description: Text('Anyone with the link can view.'),
        child: Text('Content'),
      ),
    ),
    _Case(
      'right, with a title, a description and content',
      () => const DsDrawer(
        side: DsDrawerSide.right,
        title: Text('Edit details'),
        description: Text('Changes save when you close.'),
        child: Text('Content'),
      ),
    ),
  ],
  'input': <_Case>[
    _Case(
      'hint',
      () => const DsInput(hintText: 'Hint', leadingIcon: Icon(Icons.search)),
      needsMaterial: true,
    ),
    _Case(
      'typed text',
      () => DsInput(controller: TextEditingController(text: 'Typed')),
      needsMaterial: true,
    ),
  ],
  'meter': <_Case>[
    _Case(
      'label and value',
      () => const DsMeter(value: 68, label: Text('Storage'), showValue: true),
    ),
  ],
  'text_area': <_Case>[
    _Case(
      'hint',
      () => const DsTextArea(hintText: 'Hint'),
      needsMaterial: true,
    ),
    _Case(
      'typed text',
      () => DsTextArea(controller: TextEditingController(text: 'Typed')),
      needsMaterial: true,
    ),
  ],
  'toast': <_Case>[
    _Case(
      'default appearance, with a description and an action',
      () => const DsToast(
        title: 'Saved',
        description: 'Your habit is stored.',
        icon: Icon(Icons.check),
        actions: <Widget>[DsButton(onPressed: _noop, child: Text('Undo'))],
      ),
    ),
    _Case(
      'card, with a description and two actions',
      () => const DsToast(
        appearance: DsToastAppearance.card,
        type: DsToastType.success,
        title: 'Saved',
        description: 'Your habit is stored.',
        icon: Icon(Icons.check),
        actions: <Widget>[
          DsButton(onPressed: _noop, child: Text('Undo')),
          DsButton(onPressed: _noop, child: Text('Close')),
        ],
      ),
    ),
  ],
};

const Key _hostKey = ValueKey<String>('text-decoration-guard-host');

/// A MaterialApp with the colours registered and no Scaffold or Material
/// below it, as when an app places a widget in a bare Stack: the ambient text
/// style is the underlined fallback MaterialApp gives WidgetsApp.
Widget _host(Widget child, {required bool needsMaterial}) => MaterialApp(
  theme: ThemeData(extensions: const <ThemeExtension<dynamic>>[DsColors.light]),
  home: KeyedSubtree(
    key: _hostKey,
    child: Builder(
      builder: (context) {
        final Widget content = Center(
          child: SizedBox(width: 400, child: Center(child: child)),
        );
        if (!needsMaterial) return content;
        return Material(
          type: MaterialType.transparency,
          textStyle: DefaultTextStyle.of(context).style,
          child: content,
        );
      },
    ),
  ),
);

/// The decoration a span draws with, when it sets one that is not `none`.
String? _decorated(TextStyle? style) {
  final TextDecoration? decoration = style?.decoration;
  if (decoration == null || decoration == TextDecoration.none) return null;
  return '$decoration';
}

void main() {
  test('every widget folder under lib/src/ has an entry in this guard', () {
    final List<String> folders =
        Directory('lib/src')
            .listSync()
            .whereType<Directory>()
            .map((d) => d.path.split(RegExp(r'[\\/]')).last)
            .toList()
          ..sort();
    final List<String> covered = _cases.keys.toList()..sort();
    expect(
      covered,
      folders,
      reason:
          'Each widget folder needs cases in _cases (ADR 0015, rule 10), and '
          'each entry must name an existing folder.',
    );
  });

  test('no widget applies a DefaultTextStyle but through the shared piece', () {
    final RegExp direct = RegExp(r'DefaultTextStyle(\.merge)?\s*\(');
    final List<String> offenders = <String>[
      for (final File file
          in Directory('lib/src')
              .listSync(recursive: true)
              .whereType<File>()
              .where((f) => f.path.endsWith('.dart')))
        if (!file.path.endsWith('ds_text_style_scope.dart') &&
            direct.hasMatch(file.readAsStringSync()))
          file.path,
    ];
    expect(
      offenders,
      isEmpty,
      reason:
          'Apply a text style with DsTextStyleScope '
          '(lib/src/ds_text_style_scope.dart), which resets the decoration.',
    );
  });

  for (final MapEntry<String, List<_Case>> entry in _cases.entries) {
    for (final _Case c in entry.value) {
      testWidgets('${entry.key}, ${c.name}: no text inherits a decoration', (
        tester,
      ) async {
        await tester.pumpWidget(
          _host(c.build(), needsMaterial: c.needsMaterial),
        );

        // The precondition: the ambient style is the underlined fallback, so
        // a widget that inherits it would show the underline.
        expect(
          DefaultTextStyle.of(tester.element(find.byKey(_hostKey)))
              .style
              .decoration,
          TextDecoration.underline,
        );

        final Finder inHost = find.descendant(
          of: find.byKey(_hostKey),
          matching: find.byType(RichText),
        );
        final Finder editable = find.descendant(
          of: find.byKey(_hostKey),
          matching: find.byType(EditableText),
        );
        final List<String> found = <String>[];
        for (final RichText rich in tester.widgetList<RichText>(inHost)) {
          rich.text.visitChildren((span) {
            final String? d = _decorated(span.style);
            if (d != null) found.add('"${span.toPlainText()}": $d');
            return true;
          });
        }
        for (final EditableText field in tester.widgetList<EditableText>(
          editable,
        )) {
          final String? d = _decorated(field.style);
          if (d != null) found.add('"${field.controller.text}": $d');
        }

        expect(
          tester.widgetList(inHost).length + tester.widgetList(editable).length,
          greaterThan(0),
          reason: 'The case renders no text, so it checks nothing.',
        );
        expect(found, isEmpty);
      });
    }
  }
}
