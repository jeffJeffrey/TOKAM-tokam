import 'package:flutter_test/flutter_test.dart';
import 'package:terrain/domain/module.dart';
import 'package:terrain/ui/session/vue_modele_session.dart';

import 'moteur_session_test.dart' show moduleDeTest, sequence;

void main() {
  group('minuteur de sequence', () {
    test('decompte le temps restant sur la duree prescrite', () {
      final vm = VueModeleSession(module: moduleDeTest());
      expect(vm.restant, const Duration(minutes: 5));
      vm.avancerDe(const Duration(minutes: 2));
      expect(vm.restant, const Duration(minutes: 3));
      expect(vm.enDepassement, isFalse);
    });

    test('signale le depassement au lieu de rendre un restant negatif', () {
      final vm = VueModeleSession(module: moduleDeTest());
      vm.avancerDe(const Duration(minutes: 7));
      expect(vm.restant, Duration.zero);
      expect(vm.enDepassement, isTrue);
    });

    test('affiche un chronometre quand la duree officielle manque', () {
      final vm = VueModeleSession(
        module: moduleDeTest(sequences: [sequence(1, null), sequence(2, 10)]),
      );
      expect(vm.dureePrescrite, isNull);
      expect(vm.restant, isNull);
      vm.avancerDe(const Duration(minutes: 3));
      expect(vm.ecoule, const Duration(minutes: 3));
      expect(vm.enDepassement, isFalse);
    });

    test('remet le temps a zero en changeant de sequence', () {
      final vm = VueModeleSession(module: moduleDeTest());
      vm.avancerDe(const Duration(minutes: 4));
      vm.suivante();
      expect(vm.ecoule, Duration.zero);
      expect(vm.ordreCourant, 2);
    });
  });

  group('navigation dans la session', () {
    test('ne recule pas avant la premiere sequence', () {
      final vm = VueModeleSession(module: moduleDeTest());
      vm.precedente();
      expect(vm.ordreCourant, 1);
    });

    test('ne depasse pas la derniere sequence', () {
      final vm = VueModeleSession(module: moduleDeTest());
      vm.allerA(3);
      vm.suivante();
      expect(vm.ordreCourant, 3);
      expect(vm.estDerniere, isTrue);
    });

    test('notifie ses auditeurs a chaque changement', () {
      final vm = VueModeleSession(module: moduleDeTest());
      var notifications = 0;
      vm.addListener(() => notifications++);
      vm.avancerDe(const Duration(seconds: 1));
      vm.suivante();
      expect(notifications, greaterThanOrEqualTo(2));
    });
  });

  group('controle de fidelite auto-renseigne', () {
    test('consigne comme realisee une sequence quittee vers l avant', () {
      final vm = VueModeleSession(module: moduleDeTest());
      vm.avancerDe(const Duration(minutes: 6));
      vm.suivante();
      final ligne = vm.lignesFidelite.single;
      expect(ligne.sequenceOrdre, 1);
      expect(ligne.realisee, isTrue);
      expect(ligne.dureeReelleMinutes, 6);
    });

    test('consigne comme non realisee une sequence explicitement passee', () {
      final vm = VueModeleSession(module: moduleDeTest());
      vm.passer();
      final ligne = vm.lignesFidelite.single;
      expect(ligne.realisee, isFalse);
      expect(ligne.dureeReelleMinutes, isNull);
      expect(vm.ordreCourant, 2);
    });

    test('ne consigne rien sur une sequence seulement visitee', () {
      final vm = VueModeleSession(module: moduleDeTest());
      vm.allerA(2);
      expect(vm.lignesFidelite, isEmpty);
    });

    test('fait baisser le taux de fidelite quand une sequence est passee', () {
      final vm = VueModeleSession(module: moduleDeTest());
      vm.suivante();
      vm.passer();
      vm.terminer();
      expect(vm.tauxFideliteCourant, closeTo(2 / 3, 1e-9));
    });

    test('atteint 1 quand toutes les sequences sont deroulees', () {
      final vm = VueModeleSession(module: moduleDeTest());
      vm.suivante();
      vm.suivante();
      vm.terminer();
      expect(vm.tauxFideliteCourant, 1);
    });
  });

  group('module reel du guide', () {
    test('le module 8 structure ne bloque pas la navigation', () {
      // Sequences whose official timing is missing must still be navigable:
      // the app has to be usable while the guide is being transcribed.
      final module = Module.depuisJson({
        'numero': 8,
        'titre': 'Discipline positive',
        'objectifs': ['x'],
        'dureeTotaleMinutes': 120,
        'slogan': 'x',
        'devoirMaison': 'x',
        'messagesCles': <String>[],
        'sequences': [
          {
            'ordre': 1,
            'titre': 'Accueil',
            'type': 'accueil',
            'dureeMinutes': 5,
            'scriptAnimation': 'TODO_CONTENU_MINPROFF — a relever',
            'responsable': 'animateur',
            'segmentsAudio': ['m08-s01-accueil-ybb'],
          },
          {
            'ordre': 2,
            'titre': 'TODO_CONTENU_MINPROFF — titre',
            'type': 'conte',
            'dureeMinutes': null,
            'scriptAnimation': 'TODO_CONTENU_MINPROFF — a relever',
            'responsable': 'les_deux',
            'segmentsAudio': ['m08-s02-conte-ybb'],
          },
        ],
      });

      final vm = VueModeleSession(module: module);
      expect(vm.sequenceCourante.attendLeTexteOfficiel, isTrue);
      vm.suivante();
      expect(vm.ordreCourant, 2);
      expect(vm.restant, isNull);
    });
  });
}
