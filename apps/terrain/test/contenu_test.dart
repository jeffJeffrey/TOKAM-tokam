import 'dart:convert';
import 'dart:io';

import 'package:flutter_test/flutter_test.dart';
import 'package:terrain/domain/module.dart';
import 'package:terrain/domain/moteur_session.dart';
import 'package:terrain/domain/programme.dart';

/// Every module bundled in the APK must be readable by the app. A file the
/// session engine cannot parse would only show up in front of a group.
void main() {
  final fichiers =
      Directory('assets/contenu')
          .listSync()
          .whereType<File>()
          .where((f) => f.path.endsWith('.json'))
          .toList()
        ..sort((a, b) => a.path.compareTo(b.path));

  test('le pack contient des modules', () {
    expect(fichiers, isNotEmpty);
  });

  for (final fichier in fichiers) {
    test('${fichier.uri.pathSegments.last} se lit et se deroule', () {
      final module = Module.depuisJson(
        jsonDecode(fichier.readAsStringSync()) as Map<String, dynamic>,
      );
      expect(module.sequences, isNotEmpty);
      expect(module.objectifs, isNotEmpty);
      // The engine can walk the module from the first to the last sequence.
      var ordre = 1;
      while (!estDerniereSequence(module, ordre)) {
        ordre = sequenceSuivante(module, ordre)!.ordre;
      }
      expect(ordre, module.sequences.length);
    });
  }

  test('chaque etape du cycle a son module dans le pack', () {
    final numeros = {
      for (final f in fichiers)
        (jsonDecode(f.readAsStringSync()) as Map<String, dynamic>)['numero']
            as num,
    };
    expect(numeros, containsAll(Programme.numeros));
  });
}
