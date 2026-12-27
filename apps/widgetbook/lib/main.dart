// Hand-written. The Widgetbook app that reviews the widgets of packages/ui_dart
// (ADR 0016). Use cases live here, one folder per widget, never in the package.

import 'package:ds_tokens/ds_tokens.dart';
import 'package:material_ui/material_ui.dart';
import 'package:widgetbook/widgetbook.dart';

import 'badge/badge_use_cases.dart';
import 'button/button_use_cases.dart';
import 'card/card_use_cases.dart';
import 'checkbox/checkbox_use_cases.dart';
import 'checkbox_chip/checkbox_chip_use_cases.dart';
import 'drawer/drawer_use_cases.dart';
import 'input/input_use_cases.dart';
import 'meter/meter_use_cases.dart';
import 'text_area/text_area_use_cases.dart';
import 'toast/toast_use_cases.dart';

void main() => runApp(const WidgetbookApp());

class WidgetbookApp extends StatelessWidget {
  const WidgetbookApp({super.key});

  @override
  Widget build(BuildContext context) {
    return Widgetbook(
      appBuilder: _appBuilder,
      directories: <WidgetbookNode>[
        badgeComponent,
        buttonComponent,
        cardComponent,
        checkboxComponent,
        checkboxChipComponent,
        drawerComponent,
        inputComponent,
        meterComponent,
        textAreaComponent,
        toastComponent,
      ],
      addons: <WidgetbookAddon>[
        // ADR 0016, rule 4: every instance of the colours class.
        ThemeAddon<DsColors>(
          themes: const <WidgetbookTheme<DsColors>>[
            WidgetbookTheme(name: 'light', data: DsColors.light),
            WidgetbookTheme(name: 'dark', data: DsColors.dark),
          ],
          themeBuilder: _themeBuilder,
        ),
        AlignmentAddon(),
      ],
    );
  }
}

/// The app each use case runs in: Material from `material_ui`, the library the
/// widgets are built on, rather than the SDK's deprecated one.
Widget _appBuilder(BuildContext context, Widget child) {
  return MaterialApp(
    debugShowCheckedModeBanner: false,
    home: Material(child: child),
  );
}

/// Registers the chosen colours the way an app does, and paints the page in
/// the theme's default background so a dark theme is seen on dark.
Widget _themeBuilder(BuildContext context, DsColors colors, Widget child) {
  return Theme(
    data: ThemeData(extensions: <ThemeExtension<dynamic>>[colors]),
    child: ColoredBox(color: colors.bgDefault, child: child),
  );
}
