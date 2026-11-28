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

  /// Derived tints, for surfaces only — never for text.
  static const Color indigoPale = Color(0xFFE8EDF4);
  static const Color safranPale = Color(0xFFFDF1D6);
  static const Color feuillePale = Color(0xFFE3F1EA);
  static const Color briquePale = Color(0xFFF8E4DF);
  static const Color sable = Color(0xFFF6F2EA);
  static const Color blanc = Color(0xFFFFFFFF);

  /// Secondary text: still 9:1 on paper.
  static const Color encreDouce = Color(0xFF3A4A5E);

  /// Minimum tap target. A finger, a scratched screen, full sun.
  static const double cibleTactile = 64;
  static const double rayon = 16;
  static const double rayonCarte = 24;
  static const double trait = 3;

  /// No text below 18 px anywhere a relay or a parent can see it.
  static const double texteSm = 18;
  static const double texteMd = 20;
  static const double texteLg = 28;
  static const double texteXl = 44;

  static const String policeTexte = 'NotoSans';
  static const String policeTitre = 'NotoSansDisplay';

  static const Duration animation = Duration(milliseconds: 280);
  static const Curve courbe = Curves.easeOutCubic;
}

ThemeData themeTokam() {
  const schema = ColorScheme(
    brightness: Brightness.light,
    primary: Tokam.indigo,
    onPrimary: Tokam.papier,
    primaryContainer: Tokam.indigoPale,
    onPrimaryContainer: Tokam.encre,
    secondary: Tokam.safran,
    onSecondary: Tokam.encre,
    secondaryContainer: Tokam.safranPale,
    onSecondaryContainer: Tokam.encre,
    tertiary: Tokam.feuille,
    onTertiary: Tokam.papier,
    tertiaryContainer: Tokam.feuillePale,
    onTertiaryContainer: Tokam.encre,
    error: Tokam.brique,
    onError: Tokam.papier,
    errorContainer: Tokam.briquePale,
    onErrorContainer: Tokam.encre,
    surface: Tokam.papier,
    onSurface: Tokam.encre,
    onSurfaceVariant: Tokam.encreDouce,
    surfaceContainerLowest: Tokam.blanc,
    surfaceContainerLow: Tokam.blanc,
    surfaceContainer: Tokam.sable,
    surfaceContainerHigh: Tokam.sable,
    surfaceContainerHighest: Tokam.trame,
    outline: Tokam.indigo,
    outlineVariant: Tokam.trame,
    shadow: Color(0x33000000),
  );

  const texte = TextTheme(
    displayLarge: TextStyle(
      fontFamily: Tokam.policeTitre,
      fontSize: Tokam.texteXl,
      fontWeight: FontWeight.w800,
      height: 1.1,
      letterSpacing: -0.5,
      color: Tokam.encre,
    ),
    headlineLarge: TextStyle(
      fontFamily: Tokam.policeTitre,
      fontSize: 34,
      fontWeight: FontWeight.w800,
      height: 1.15,
      color: Tokam.encre,
    ),
    headlineMedium: TextStyle(
      fontFamily: Tokam.policeTitre,
      fontSize: Tokam.texteLg,
      fontWeight: FontWeight.w800,
      height: 1.2,
      color: Tokam.encre,
    ),
    titleLarge: TextStyle(
      fontFamily: Tokam.policeTitre,
      fontSize: 22,
      fontWeight: FontWeight.w800,
      height: 1.25,
      color: Tokam.encre,
    ),
    titleMedium: TextStyle(
      fontSize: Tokam.texteMd,
      fontWeight: FontWeight.w700,
      height: 1.3,
      color: Tokam.encre,
    ),
    bodyLarge: TextStyle(
      fontSize: Tokam.texteMd,
      height: 1.5,
      color: Tokam.encre,
    ),
    bodyMedium: TextStyle(
      fontSize: Tokam.texteSm,
      height: 1.45,
      color: Tokam.encre,
    ),
    bodySmall: TextStyle(
      fontSize: Tokam.texteSm,
      height: 1.4,
      color: Tokam.encreDouce,
    ),
    labelLarge: TextStyle(fontSize: Tokam.texteMd, fontWeight: FontWeight.w700),
    labelMedium: TextStyle(
      fontSize: Tokam.texteSm,
      fontWeight: FontWeight.w700,
    ),
    labelSmall: TextStyle(fontSize: Tokam.texteSm, fontWeight: FontWeight.w700),
  );

  const formeBouton = RoundedRectangleBorder(
    borderRadius: BorderRadius.all(Radius.circular(Tokam.rayon)),
  );

  return ThemeData(
    useMaterial3: true,
    colorScheme: schema,
    fontFamily: Tokam.policeTexte,
    scaffoldBackgroundColor: Tokam.papier,
    textTheme: texte,
    visualDensity: VisualDensity.standard,
    materialTapTargetSize: MaterialTapTargetSize.padded,
    splashFactory: InkSparkle.constantTurbulenceSeedSplashFactory,
    pageTransitionsTheme: const PageTransitionsTheme(
      builders: {
        TargetPlatform.android: FadeForwardsPageTransitionsBuilder(),
        TargetPlatform.linux: FadeForwardsPageTransitionsBuilder(),
      },
    ),
    filledButtonTheme: FilledButtonThemeData(
      style: FilledButton.styleFrom(
        minimumSize: const Size.fromHeight(Tokam.cibleTactile),
        padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 12),
        textStyle: const TextStyle(
          fontFamily: Tokam.policeTexte,
          fontSize: Tokam.texteMd,
          fontWeight: FontWeight.w700,
        ),
        iconSize: 30,
        shape: formeBouton,
        elevation: 0,
      ),
    ),
    outlinedButtonTheme: OutlinedButtonThemeData(
      style: OutlinedButton.styleFrom(
        minimumSize: const Size(Tokam.cibleTactile, Tokam.cibleTactile),
        foregroundColor: Tokam.indigo,
        side: const BorderSide(color: Tokam.indigo, width: Tokam.trait),
        padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 12),
        textStyle: const TextStyle(
          fontFamily: Tokam.policeTexte,
          fontSize: Tokam.texteMd,
          fontWeight: FontWeight.w700,
        ),
        iconSize: 28,
        shape: formeBouton,
      ),
    ),
    textButtonTheme: TextButtonThemeData(
      style: TextButton.styleFrom(
        minimumSize: const Size(Tokam.cibleTactile, Tokam.cibleTactile),
        textStyle: const TextStyle(
          fontFamily: Tokam.policeTexte,
          fontSize: Tokam.texteSm,
          fontWeight: FontWeight.w700,
        ),
        shape: formeBouton,
      ),
    ),
    iconButtonTheme: IconButtonThemeData(
      style: IconButton.styleFrom(
        minimumSize: const Size(Tokam.cibleTactile, Tokam.cibleTactile),
        iconSize: 30,
      ),
    ),
    appBarTheme: const AppBarTheme(
      backgroundColor: Tokam.papier,
      foregroundColor: Tokam.encre,
      surfaceTintColor: Colors.transparent,
      elevation: 0,
      scrolledUnderElevation: 2,
      centerTitle: false,
      toolbarHeight: 68,
      iconTheme: IconThemeData(size: 30, color: Tokam.indigo),
      titleTextStyle: TextStyle(
        fontFamily: Tokam.policeTitre,
        fontSize: 22,
        fontWeight: FontWeight.w800,
        color: Tokam.encre,
      ),
    ),
    navigationBarTheme: NavigationBarThemeData(
      height: 84,
      backgroundColor: Tokam.blanc,
      surfaceTintColor: Colors.transparent,
      indicatorColor: Tokam.safranPale,
      elevation: 3,
      labelBehavior: NavigationDestinationLabelBehavior.alwaysShow,
      iconTheme: WidgetStateProperty.resolveWith(
        (etats) => IconThemeData(
          size: 30,
          color: etats.contains(WidgetState.selected)
              ? Tokam.indigo
              : Tokam.encreDouce,
        ),
      ),
      labelTextStyle: WidgetStateProperty.resolveWith(
        (etats) => TextStyle(
          fontFamily: Tokam.policeTexte,
          fontSize: Tokam.texteSm,
          fontWeight: etats.contains(WidgetState.selected)
              ? FontWeight.w700
              : FontWeight.w400,
          color: Tokam.encre,
        ),
      ),
    ),
    cardTheme: const CardThemeData(
      color: Tokam.blanc,
      surfaceTintColor: Colors.transparent,
      elevation: 0,
      margin: EdgeInsets.zero,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.all(Radius.circular(Tokam.rayonCarte)),
        side: BorderSide(color: Tokam.trame, width: 1.5),
      ),
    ),
    inputDecorationTheme: const InputDecorationTheme(
      filled: true,
      fillColor: Tokam.blanc,
      contentPadding: EdgeInsets.symmetric(horizontal: 20, vertical: 20),
      labelStyle: TextStyle(fontSize: Tokam.texteSm, color: Tokam.encreDouce),
      hintStyle: TextStyle(fontSize: Tokam.texteSm, color: Tokam.encreDouce),
      floatingLabelStyle: TextStyle(fontSize: Tokam.texteSm),
      border: OutlineInputBorder(
        borderRadius: BorderRadius.all(Radius.circular(Tokam.rayon)),
      ),
      enabledBorder: OutlineInputBorder(
        borderRadius: BorderRadius.all(Radius.circular(Tokam.rayon)),
        borderSide: BorderSide(color: Tokam.trame, width: 2),
      ),
      focusedBorder: OutlineInputBorder(
        borderRadius: BorderRadius.all(Radius.circular(Tokam.rayon)),
        borderSide: BorderSide(color: Tokam.indigo, width: Tokam.trait),
      ),
    ),
    snackBarTheme: const SnackBarThemeData(
      behavior: SnackBarBehavior.floating,
      backgroundColor: Tokam.encre,
      contentTextStyle: TextStyle(
        fontFamily: Tokam.policeTexte,
        fontSize: Tokam.texteSm,
        color: Tokam.papier,
      ),
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.all(Radius.circular(Tokam.rayon)),
      ),
    ),
    progressIndicatorTheme: const ProgressIndicatorThemeData(
      color: Tokam.safran,
      linearTrackColor: Tokam.trame,
    ),
    dividerTheme: const DividerThemeData(color: Tokam.trame, thickness: 1.5),
    bottomSheetTheme: const BottomSheetThemeData(
      backgroundColor: Tokam.papier,
      surfaceTintColor: Colors.transparent,
      showDragHandle: true,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(28)),
      ),
    ),
    switchTheme: SwitchThemeData(
      thumbColor: WidgetStateProperty.resolveWith(
        (e) =>
            e.contains(WidgetState.selected) ? Tokam.papier : Tokam.encreDouce,
      ),
      trackColor: WidgetStateProperty.resolveWith(
        (e) => e.contains(WidgetState.selected) ? Tokam.feuille : Tokam.trame,
      ),
    ),
  );
}
