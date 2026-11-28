import 'dart:convert';
import 'dart:math';

import 'package:flutter_test/flutter_test.dart';
import 'package:terrain/domain/paquet_sync.dart';

/// Sync packet, as specified by CONTRAT-SYNC v1.
void main() {
  final paquet = PaquetSync(
    appareilId: 'app-1',
    relaisId: 'r' * 64,
    commune: 'Dschang',
    envoyeLe: DateTime.utc(2026, 11, 28, 10),
    groupes: [
      GroupeSync(
        id: 'g1',
        nom: 'Foto',
        langue: 'ybb',
        creeLe: DateTime.utc(2026, 9, 1),
      ),
    ],
    participants: [
      ParticipantSync(
        idHache: 'a' * 64,
        groupeId: 'g1',
        sexe: 'F',
        role: 'mere',
        trancheAgeEnfant: '6-11',
        langue: 'ybb',
        handicapDeclare: null,
        inscritLe: DateTime.utc(2026, 9, 1),
      ),
    ],
    seances: [
      SeanceSync(
        id: 's1',
        groupeId: 'g1',
        moduleNumero: 8,
        debut: DateTime.utc(2026, 11, 20, 14),
        fin: DateTime.utc(2026, 11, 20, 16),
        dureeMinutes: 118,
        sequencesPrevues: 9,
        sequencesRealisees: 8,
        fidelite: 1.2,
        presents: ['a' * 64],
        devoirRevu: true,
        evaluation: const EvaluationSync(
          questions: 2,
          reponsesCorrectesMoyenne: 0.75,
        ),
        audioJoue: ['m08-s02-science-ybb'],
      ),
    ],
    alertes: [
      AlerteSync(
        id: 'al1',
        leve: DateTime.utc(2026, 11, 2),
        niveau: NiveauAlerte.dangerImmediat,
        commune: 'Dschang',
        transmiseA: DestinataireAlerte.centreSocial,
        statut: StatutAlerte.transmise,
      ),
    ],
  );

  test('respecte les noms et valeurs du contrat', () {
    final json = jsonDecode(paquet.versTexte()) as Map<String, dynamic>;
    expect(json['version'], 1);
    expect(json['departement'], 'Menoua');
    expect(json['region'], 'Ouest');
    final seance = (json['seances'] as List).single as Map<String, dynamic>;
    expect(seance['moduleNumero'], 8);
    expect(seance['debut'], '2026-11-20T14:00:00.000Z');
    expect(seance['evaluation'], {
      'questions': 2,
      'reponsesCorrectesMoyenne': 0.75,
    });
    final alerte = (json['alertes'] as List).single as Map<String, dynamic>;
    expect(alerte['niveau'], 'danger_immediat');
    expect(alerte['transmiseA'], 'centre_social');
    expect(alerte['delaiPriseEnChargeHeures'], isNull);
  });

  test('borne la fidelite a 1', () {
    final json = jsonDecode(paquet.versTexte()) as Map<String, dynamic>;
    expect((json['seances'] as List).single['fidelite'], 1.0);
  });

  test('ne porte aucun champ identifiant un enfant ou un nom', () {
    final texte = paquet.versTexte().toLowerCase();
    for (final interdit in [
      '"nom":"',
      'prenom',
      'photo',
      'naissance',
      'age"',
    ]) {
      if (interdit == '"nom":"') {
        // Seul le groupe a un nom, choisi par le relais.
        expect(RegExp('"nom"').allMatches(texte).length, 1);
        continue;
      }
      expect(texte.contains(interdit), isFalse, reason: interdit);
    }
    final participant =
        (jsonDecode(paquet.versTexte())['participants'] as List).single
            as Map<String, dynamic>;
    expect(participant.keys.toSet(), {
      'idHache',
      'groupeId',
      'sexe',
      'role',
      'trancheAgeEnfant',
      'langue',
      'handicapDeclare',
      'inscritLe',
    });
  });

  test('un paquet sans seance ni alerte est vide', () {
    final vide = PaquetSync(
      appareilId: 'a',
      relaisId: 'r',
      commune: 'Dschang',
      envoyeLe: DateTime.utc(2026),
    );
    expect(vide.estVide, isTrue);
    expect(paquet.estVide, isFalse);
  });

  group('repli QR', () {
    test('decoupe et recompose a l identique, dans le desordre', () {
      final texte = paquet.versTexte();
      final codes = CodageQr.decouper(texte, taille: 120);
      expect(codes.length, greaterThan(1));
      expect(codes.every((c) => c.startsWith('TKM1|')), isTrue);
      expect(CodageQr.recomposer(codes.reversed), texte);
    });

    test('refuse un paquet incomplet', () {
      final codes = CodageQr.decouper(paquet.versTexte(), taille: 120);
      expect(() => CodageQr.recomposer(codes.skip(1)), throwsFormatException);
    });

    test('chaque code tient dans un QR', () {
      for (final code in CodageQr.decouper(paquet.versTexte())) {
        expect(code.length, lessThanOrEqualTo(CodageQr.tailleMorceau + 16));
      }
    });
  });

  test('genere des UUID v4 distincts', () {
    final rng = Random(1);
    final a = nouvelUuid(rng);
    final b = nouvelUuid(rng);
    expect(a, isNot(b));
    expect(
      RegExp(
        r'^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$',
      ).hasMatch(a),
      isTrue,
    );
  });
}
