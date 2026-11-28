import 'dart:convert';

import 'package:flutter/services.dart';

import '../domain/langue.dart';

/// A parent question answered by a human recording, shipped in the APK.
class ClipVoix {
  const ClipVoix({
    required this.id,
    required this.module,
    required this.sequenceOrdre,
    required this.pages,
    required this.titres,
    required this.langues,
  });

  /// Without the language suffix, e.g. `m08-r01-frapper`.
  final String id;
  final num module;
  final int sequenceOrdre;
  final String pages;
  final Map<String, String> titres;
  final List<Langue> langues;

  /// Title in the interface language; French when no translation exists.
  String titre(String codeLangue) => titres[codeLangue] ?? titres['fr'] ?? id;

  String segment(Langue langue) => '$id-${langue.code}';

  factory ClipVoix.depuisJson(Map<String, dynamic> json) => ClipVoix(
    id: json['id'] as String,
    module: json['module'] as num,
    sequenceOrdre: json['sequenceOrdre'] as int,
    pages: json['pages'] as String? ?? '',
    titres: (json['titre'] as Map<String, dynamic>).cast<String, String>(),
    langues: [
      for (final code in (json['langues'] as List<dynamic>).cast<String>())
        ?Langue.parCode(code),
    ],
  );
}

/// Index of the human recordings bundled with the app
/// (`assets/audio/voix-parents.json`). Nothing here is synthesised: an entry
/// exists only because a native speaker recorded it.
class IndexVoix {
  const IndexVoix({this.bundle});

  final AssetBundle? bundle;

  static const String chemin = 'assets/audio/voix-parents.json';

  Future<List<ClipVoix>> charger() async {
    try {
      final brut = await (bundle ?? rootBundle).loadString(chemin);
      final json = jsonDecode(brut) as Map<String, dynamic>;
      return [
        for (final clip in json['clips'] as List<dynamic>)
          ClipVoix.depuisJson(clip as Map<String, dynamic>),
      ];
    } catch (_) {
      return const [];
    }
  }
}
