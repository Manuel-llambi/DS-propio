// Hand-written. Not exported: how every widget of this package applies the
// text style it gives its text (ADR 0015, rule 10).

import 'package:flutter/widgets.dart';

/// Applies [style] to the text below it, over the ambient [DefaultTextStyle],
/// with no text decoration.
///
/// `DefaultTextStyle.merge` keeps every property [style] leaves null,
/// `decoration` included. Outside a Material, the ambient style is the
/// fallback MaterialApp gives WidgetsApp, a double yellow underline, so text
/// would inherit it. On the web a component never shows an ancestor's
/// underline, so the widget resets it here.
class DsTextStyleScope extends StatelessWidget {
  /// Creates a scope that gives [child]'s text [style] and no decoration.
  const DsTextStyleScope({
    super.key,
    this.style,
    this.softWrap,
    this.maxLines,
    required this.child,
  });

  /// The widget's text style; the properties it leaves null are inherited,
  /// except `decoration`, which is always `none`.
  final TextStyle? style;

  /// As [DefaultTextStyle.softWrap]; null inherits it.
  final bool? softWrap;

  /// As [DefaultTextStyle.maxLines]; null inherits it.
  final int? maxLines;

  /// The widget below this one, whose text takes [style].
  final Widget child;

  @override
  Widget build(BuildContext context) => DefaultTextStyle.merge(
    style: (style ?? const TextStyle()).copyWith(
      decoration: TextDecoration.none,
    ),
    softWrap: softWrap,
    maxLines: maxLines,
    child: child,
  );
}
