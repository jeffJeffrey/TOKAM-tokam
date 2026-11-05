import 'package:flutter/material.dart';

/// Design tokens, ported from `brand/tokens.css`.
///
/// The constraints behind these values are not cosmetic: readability in direct
/// sunlight, low-end Android screens, and users who may not read. Hence the 18 px
/// floor on text and the 64 px floor on tap targets — see CLAUDE.md.
abstract final class Tokam {
  static const Color indigo = Color(0xFF1F3A5F);
  static const Color encre = Color(0xFF12233A);
  static const Color safran = Color(0xFFF2A516);
  static const Color feuille = Color(0xFF2E7D5B);
  static const Color brique = Color(0xFFC2452D);
  static const Color papier = Color(0xFFFDFCFA);
  static const Color trame = Color(0xFFE7E3DB);

  /// Minimum tap target. A finger, a scratched screen, full sun.
  static const double cibleTactile = 64;
  static const double rayon = 16;
  static const double trait = 3;

  /// No text below 18 px anywhere a relay or a parent can see it.
  static const double texteSm = 18;
  static const double texteMd = 20;
  static const double texteLg = 28;
  static const double texteXl = 44;
}

ThemeData themeTokam() {
  const base = ColorScheme.light(
    primary: Tokam.indigo,
    onPrimary: Tokam.papier,
    secondary: Tokam.safran,
    onSecondary: Tokam.encre,
    tertiary: Tokam.feuille,
    error: Tokam.brique,
    surface: Tokam.papier,
    onSurface: Tokam.encre,
  );

  return ThemeData(
    useMaterial3: true,
    colorScheme: base,
    scaffoldBackgroundColor: Tokam.papier,
    textTheme: const TextTheme(
      displayLarge: TextStyle(
        fontSize: Tokam.texteXl,
        fontWeight: FontWeight.w800,
        color: Tokam.encre,
      ),
      headlineMedium: TextStyle(
        fontSize: Tokam.texteLg,
        fontWeight: FontWeight.w700,
        color: Tokam.encre,
      ),
      bodyLarge: TextStyle(
        fontSize: Tokam.texteMd,
        height: 1.5,
        color: Tokam.encre,
      ),
      bodyMedium: TextStyle(
        fontSize: Tokam.texteSm,
        height: 1.5,
        color: Tokam.encre,
      ),
      labelLarge: TextStyle(
        fontSize: Tokam.texteMd,
        fontWeight: FontWeight.w700,
      ),
    ),
    filledButtonTheme: FilledButtonThemeData(
      style: FilledButton.styleFrom(
        minimumSize: const Size.fromHeight(Tokam.cibleTactile),
        padding: const EdgeInsets.symmetric(horizontal: 24),
        textStyle: const TextStyle(
          fontSize: Tokam.texteMd,
          fontWeight: FontWeight.w700,
        ),
        shape: const RoundedRectangleBorder(
          borderRadius: BorderRadius.all(Radius.circular(Tokam.rayon)),
        ),
      ),
    ),
    outlinedButtonTheme: OutlinedButtonThemeData(
      style: OutlinedButton.styleFrom(
        minimumSize: const Size(Tokam.cibleTactile, Tokam.cibleTactile),
        side: const BorderSide(color: Tokam.indigo, width: Tokam.trait),
        textStyle: const TextStyle(
          fontSize: Tokam.texteMd,
          fontWeight: FontWeight.w700,
        ),
        shape: const RoundedRectangleBorder(
          borderRadius: BorderRadius.all(Radius.circular(Tokam.rayon)),
        ),
      ),
    ),
    appBarTheme: const AppBarTheme(
      backgroundColor: Tokam.indigo,
      foregroundColor: Tokam.papier,
      titleTextStyle: TextStyle(
        fontSize: Tokam.texteMd,
        fontWeight: FontWeight.w700,
        color: Tokam.papier,
      ),
    ),
  );
}
