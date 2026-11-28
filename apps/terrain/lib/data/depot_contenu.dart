import 'dart:convert';

import 'package:flutter/services.dart';

import '../domain/module.dart';
import '../domain/programme.dart';

/// A step of the cycle, with its transcribed module when the APK carries it.
class EntreeCatalogue {
  const EntreeCatalogue({required this.etape, this.module, this.erreur});

  final EtapeProgramme etape;

  /// `null` while the module has not been transcribed from the guide yet.
  final Module? module;

  /// Set when the module file exists but could not be read: shown to the
  /// relay as "illisible", never silently dropped.
  final String? erreur;

  num get numero => etape.numero;
  bool get disponible => module != null;
  String get titre => module?.titre ?? etape.titreSommaire;
}

/// Loads modules from the asset bundle shipped inside the APK.
///
/// There is deliberately no network path here: every module must be available
/// in airplane mode from the very first launch. What the facilitator *reads*
/// never leaves the APK.
class DepotContenu {
  const DepotContenu({this.bundle});

  /// Injected by tests; the app reads the APK's own bundle.
  final AssetBundle? bundle;

  AssetBundle get _source => bundle ?? rootBundle;

  static const String _dossier = 'assets/contenu/';
  static const String _cheminModule08 = 'assets/contenu/module-08.json';

  Future<Module> chargerModule08() async {
    final brut = await _source.loadString(_cheminModule08);
    return Module.depuisJson(jsonDecode(brut) as Map<String, dynamic>);
  }

  /// Every module file found in the bundle, whatever the naming
  /// (`module-01.json`, `module-04b.json`, `module-fin.json`…): the numero
  /// inside the file is the reference, not the file name.
  Future<List<String>> _fichiersModules() async {
    final manifeste = await AssetManifest.loadFromAssetBundle(_source);
    return manifeste
        .listAssets()
        .where((a) => a.startsWith(_dossier) && a.endsWith('.json'))
        .where((a) => a.split('/').last.startsWith('module'))
        .toList()
      ..sort();
  }

  /// The full cycle, in programme order, each step joined with its module when
  /// transcribed. Modules outside the cycle numbering (0, 4b) are appended in
  /// numeric order, so nothing transcribed is ever hidden.
  Future<List<EntreeCatalogue>> chargerCatalogue() async {
    final modules = <num, Module>{};
    final erreurs = <String>[];
    List<String> fichiers;
    try {
      fichiers = await _fichiersModules();
    } catch (_) {
      fichiers = const [_cheminModule08];
    }
    for (final fichier in fichiers) {
      try {
        final brut = await _source.loadString(fichier);
        final module = Module.depuisJson(
          jsonDecode(brut) as Map<String, dynamic>,
        );
        modules[module.numero] = module;
      } catch (erreur) {
        erreurs.add('${fichier.split('/').last} : $erreur');
      }
    }

    final entrees = [
      for (final etape in Programme.cycle)
        EntreeCatalogue(etape: etape, module: modules.remove(etape.numero)),
      // Sessions of the guide outside the certificate cycle numbering (the
      // introductive session 0): shown in their place, never hidden.
      for (final module in modules.values)
        EntreeCatalogue(
          etape: EtapeProgramme(module.numero, module.titre),
          module: module,
        ),
    ]..sort((a, b) => a.numero.compareTo(b.numero));
    if (erreurs.isNotEmpty) {
      entrees.add(
        EntreeCatalogue(
          etape: const EtapeProgramme(-1, 'Fichiers illisibles'),
          erreur: erreurs.join('\n'),
        ),
      );
    }
    return entrees;
  }
}
