import 'package:flutter_test/flutter_test.dart';
import 'package:terrain/domain/module.dart';
import 'package:terrain/domain/moteur_session.dart';

/// Replays the cases of `packages/core/src/moteur-session.test.ts`. The
/// TypeScript suite is the reference specification; this one proves the Dart
/// port agrees with it, so the offline app and the rest of the system cannot
/// drift apart on the rules that come from the guide.
Sequence sequence(int ordre, int? dureeMinutes) => Sequence(
  ordre: ordre,
  titre: 'Sequence $ordre',
  type: TypeSequence.brainstorming,
  dureeMinutes: dureeMinutes,
  scriptAnimation: 'script de test',
  responsable: Responsable.animateur,
  segmentsAudio: const [],
);

Module moduleDeTest({List<Sequence>? sequences, int dureeTotaleMinutes = 30}) =>
    Module(
      numero: 99,
      titre: 'Module de test',
      objectifs: const ['objectif de test'],
      dureeTotaleMinutes: dureeTotaleMinutes,
      slogan: 'slogan de test',
      devoirMaison: 'devoir de test',
      messagesCles: const [],
      sequences:
          sequences ?? [sequence(1, 5), sequence(2, 10), sequence(3, 15)],
    );

void main() {
  group('enchainement des sequences', () {
    test('ordonne les sequences meme rendues en desordre', () {
      final module = moduleDeTest(
        sequences: [sequence(3, 15), sequence(1, 5), sequence(2, 10)],
      );
      expect(sequencesOrdonnees(module).map((s) => s.ordre).toList(), [
        1,
        2,
        3,
      ]);
    });

    test('avance et recule d une sequence', () {
      final module = moduleDeTest();
      expect(sequenceSuivante(module, 1)?.ordre, 2);
      expect(sequencePrecedente(module, 2)?.ordre, 1);
    });

    test('n a ni sequence avant la premiere ni apres la derniere', () {
      final module = moduleDeTest();
      expect(sequencePrecedente(module, 1), isNull);
      expect(sequenceSuivante(module, 3), isNull);
      expect(estDerniereSequence(module, 3), isTrue);
      expect(estDerniereSequence(module, 2), isFalse);
    });

    test('refuse un module dont les ordres ne sont pas contigus', () {
      expect(
        () => Module.depuisJson({
          'numero': 99,
          'titre': 'x',
          'objectifs': ['x'],
          'dureeTotaleMinutes': 15,
          'slogan': 'x',
          'devoirMaison': 'x',
          'messagesCles': <String>[],
          'sequences': [
            {
              'ordre': 1,
              'titre': 'a',
              'type': 'accueil',
              'dureeMinutes': 5,
              'scriptAnimation': 's',
              'responsable': 'animateur',
              'segmentsAudio': <String>[],
            },
            {
              'ordre': 3,
              'titre': 'b',
              'type': 'cloture',
              'dureeMinutes': 10,
              'scriptAnimation': 's',
              'responsable': 'animateur',
              'segmentsAudio': <String>[],
            },
          ],
        }),
        throwsFormatException,
      );
    });
  });

  group('cumul des durees', () {
    test(
      'valide un module dont les sequences totalisent la duree annoncee',
      () {
        final minutage = verifierMinutage(moduleDeTest());
        expect(minutage.cumulMinutes, 30);
        expect(minutage.coherent, isTrue);
        expect(minutage.sequencesSansDuree, isEmpty);
      },
    );

    test('signale l ecart sans le corriger', () {
      final minutage = verifierMinutage(moduleDeTest(dureeTotaleMinutes: 45));
      expect(minutage.cumulMinutes, 30);
      expect(minutage.totalAnnonceMinutes, 45);
      expect(minutage.coherent, isFalse);
    });

    test('signale les sequences sans minutage officiel', () {
      final module = moduleDeTest(
        sequences: [sequence(1, 5), sequence(2, null), sequence(3, 15)],
      );
      expect(verifierMinutage(module).sequencesSansDuree, [2]);
    });

    test('calcule la minute de debut de chaque sequence', () {
      final module = moduleDeTest();
      expect(minuteDeDebut(module, 1), 0);
      expect(minuteDeDebut(module, 2), 5);
      expect(minuteDeDebut(module, 3), 15);
    });

    test('ne devine pas une minute de debut si un minutage amont manque', () {
      final module = moduleDeTest(
        sequences: [sequence(1, null), sequence(2, 10), sequence(3, 15)],
      );
      expect(minuteDeDebut(module, 3), isNull);
    });
  });

  group('regle du certificat', () {
    const cycle = <num>[0, 7, 8];

    test('delivre le certificat quand toutes les sessions sont suivies', () {
      expect(estEligibleAuCertificat(cycle, {0, 7, 8}), isTrue);
    });

    test('refuse le certificat des qu une seule session manque', () {
      expect(estEligibleAuCertificat(cycle, {0, 7}), isFalse);
    });

    test('refuse le certificat sur un cycle vide', () {
      expect(estEligibleAuCertificat(const <num>[], {0, 7, 8}), isFalse);
    });
  });

  group('taux de fidelite', () {
    test('vaut 1 quand toutes les sequences ont ete realisees', () {
      final module = moduleDeTest();
      const lignes = [
        LigneFidelite(sequenceOrdre: 1, realisee: true, dureeReelleMinutes: 6),
        LigneFidelite(sequenceOrdre: 2, realisee: true, dureeReelleMinutes: 12),
        LigneFidelite(sequenceOrdre: 3, realisee: true, dureeReelleMinutes: 14),
      ];
      expect(tauxFidelite(module, lignes), 1);
      expect(sequencesOmises(module, lignes), isEmpty);
    });

    test('vaut la part realisee et liste les omissions', () {
      final module = moduleDeTest();
      const lignes = [
        LigneFidelite(sequenceOrdre: 1, realisee: true),
        LigneFidelite(sequenceOrdre: 2, realisee: false),
        LigneFidelite(sequenceOrdre: 3, realisee: true),
      ];
      expect(tauxFidelite(module, lignes), closeTo(2 / 3, 1e-9));
      expect(sequencesOmises(module, lignes), [2]);
    });

    test('compte les sequences non relevees comme non realisees', () {
      final module = moduleDeTest();
      const lignes = [LigneFidelite(sequenceOrdre: 1, realisee: true)];
      expect(tauxFidelite(module, lignes), closeTo(1 / 3, 1e-9));
      expect(sequencesOmises(module, lignes), [2, 3]);
    });

    test('ignore une ligne portant sur une sequence absente du module', () {
      final module = moduleDeTest();
      const lignes = [
        LigneFidelite(sequenceOrdre: 1, realisee: true),
        LigneFidelite(sequenceOrdre: 2, realisee: true),
        LigneFidelite(sequenceOrdre: 3, realisee: true),
        LigneFidelite(sequenceOrdre: 42, realisee: true),
      ];
      expect(tauxFidelite(module, lignes), 1);
    });

    test('ne compte pas deux fois une sequence relevee en double', () {
      final module = moduleDeTest();
      const lignes = [
        LigneFidelite(sequenceOrdre: 1, realisee: true),
        LigneFidelite(sequenceOrdre: 1, realisee: true),
      ];
      expect(tauxFidelite(module, lignes), closeTo(1 / 3, 1e-9));
    });
  });
}
