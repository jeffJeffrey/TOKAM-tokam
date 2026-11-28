import 'package:flutter/cupertino.dart';
import 'package:flutter/material.dart';
import 'package:flutter_localizations/flutter_localizations.dart';

import '../l10n/app_localizations.dart';

/// Pidgin and Yemba have no Material/Cupertino tables in the SDK. The app's own
/// strings come from `app_pcm.arb` / `app_ybb.arb`; the few framework strings
/// (back button tooltip, text selection menu) borrow English for Pidgin and
/// French for Yemba, which is what speakers in the Menoua read.
Locale _repli(Locale locale) => switch (locale.languageCode) {
  'pcm' => const Locale('en'),
  'ybb' => const Locale('fr'),
  _ => locale,
};

bool _sansTables(Locale locale) =>
    locale.languageCode == 'pcm' || locale.languageCode == 'ybb';

class _RepliMaterial extends LocalizationsDelegate<MaterialLocalizations> {
  const _RepliMaterial();

  @override
  bool isSupported(Locale locale) => _sansTables(locale);

  @override
  Future<MaterialLocalizations> load(Locale locale) =>
      GlobalMaterialLocalizations.delegate.load(_repli(locale));

  @override
  bool shouldReload(_RepliMaterial old) => false;
}

class _RepliCupertino extends LocalizationsDelegate<CupertinoLocalizations> {
  const _RepliCupertino();

  @override
  bool isSupported(Locale locale) => _sansTables(locale);

  @override
  Future<CupertinoLocalizations> load(Locale locale) =>
      GlobalCupertinoLocalizations.delegate.load(_repli(locale));

  @override
  bool shouldReload(_RepliCupertino old) => false;
}

class _RepliWidgets extends LocalizationsDelegate<WidgetsLocalizations> {
  const _RepliWidgets();

  @override
  bool isSupported(Locale locale) => _sansTables(locale);

  @override
  Future<WidgetsLocalizations> load(Locale locale) =>
      GlobalWidgetsLocalizations.delegate.load(_repli(locale));

  @override
  bool shouldReload(_RepliWidgets old) => false;
}

/// Delegates for every app: ours, the SDK's, and the fallbacks above. The
/// fallbacks come first so that `pcm` / `ybb` never reach a delegate that
/// does not know them.
const List<LocalizationsDelegate<Object?>> delegatesTokam = [
  AppLocalizations.delegate,
  _RepliMaterial(),
  _RepliCupertino(),
  _RepliWidgets(),
  GlobalMaterialLocalizations.delegate,
  GlobalCupertinoLocalizations.delegate,
  GlobalWidgetsLocalizations.delegate,
];

const Locale localeParDefaut = Locale('fr');

/// Device locale → app locale. A phone set to English gets English; anything
/// else (including a Cameroonian phone in French) gets French.
Locale resoudreLocale(Locale? appareil, Iterable<Locale> supportees) {
  if (appareil == null) return localeParDefaut;
  for (final locale in supportees) {
    if (locale.languageCode == appareil.languageCode) return locale;
  }
  return localeParDefaut;
}
