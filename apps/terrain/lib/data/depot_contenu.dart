import 'dart:convert';

import 'package:flutter/services.dart' show rootBundle;

import '../domain/module.dart';

/// Loads modules from the asset bundle shipped inside the APK.
///
/// There is deliberately no network path here: the module must be available in
/// airplane mode from the very first launch. Session 3 adds the local SQLite
/// store for what the facilitator writes; what they *read* never leaves the APK.
class DepotContenu {
  const DepotContenu();

  static const String _cheminModule08 = 'assets/contenu/module-08.json';

  Future<Module> chargerModule08() async {
    final brut = await rootBundle.loadString(_cheminModule08);
    return Module.depuisJson(jsonDecode(brut) as Map<String, dynamic>);
  }
}
