import 'dart:convert';
import 'dart:io';

import 'package:flutter_test/flutter_test.dart';
import 'package:terrain/data/base_locale.dart';
import 'package:terrain/data/depot_session.dart';
import 'package:terrain/data/depot_sync.dart';
import 'package:terrain/data/jeu_de_demonstration.dart';
import 'package:terrain/data/reglages.dart';
import 'package:terrain/domain/paquet_sync.dart';

/// Records what would have gone over the network, and answers as told.
class _TransportFactice implements TransportSync {
  _TransportFactice();

  int statut = 200;
  bool panne = false;
  final List<({Uri url, Map<String, dynamic> corps})> recus = [];
  final List<String?> cles = [];

  @override
  Future<({int statut, String corps})> supprimer(
    Uri url, {
    String? cle,
  }) async => (statut: 200, corps: '{}');

  @override
  Future<({int statut, String corps})> poster(
    Uri url,
    String json, {
    String? cle,
  }) async {
    if (panne) throw const SocketException('Pas de reseau');
    final corps = jsonDecode(json) as Map<String, dynamic>;
    recus.add((url: url, corps: corps));
    cles.add(cle);
    return (
      statut: statut,
      corps: jsonEncode({
        'recu': (corps['seances'] as List).length,
        'doublons': 0,
        'serveurLe': '2026-11-28T10:00:00Z',
      }),
    );
  }
}

const profilDeTest = ProfilRelais(
  nom: 'Relais de test',
  email: 'relais@exemple.cm',
  commune: 'Dschang',
  region: 'Ouest',
  departement: 'Menoua',
  relaisId: 'rl_test_relais',
  espace: 'production',
  espaceNom: 'Production',
  demonstration: false,
);

/// The outgoing queue: a closed session waits until the platform says it has
/// it, and nothing is lost when the network is not there.
void main() {
  late BaseLocale base;
  late DepotSession depot;
  late Reglages reglages;
  late _TransportFactice transport;
  late DepotSync sync;

  setUp(() async {
    base = BaseLocale.enMemoire();
    depot = DepotSession(base);
    reglages = Reglages(base);
    transport = _TransportFactice();
    sync = DepotSync(base, reglages, transport: transport);
    await reglages.definirConnexion('tkd_cle_de_test', profilDeTest);
    await depot.creerGroupe(
      id: 'g1',
      nom: 'Foto',
      langue: 'ybb',
      commune: 'Dschang',
    );
    await depot.enregistrerParticipant(
      telephoneHache: 'a' * 64,
      groupeId: 'g1',
      commune: 'Dschang',
      trancheAgeEnfant: '6-11',
      langue: 'ybb',
      sexe: 'F',
      role: 'mere',
    );
  });

  tearDown(() => base.close());

  Future<void> tenir(String id, {bool cloturer = true}) async {
    final debut = DateTime.utc(2026, 11, 20, 14);
    await depot.ouvrirSession(
      id: id,
      moduleNumero: 8,
      facilitateurRef: 'r',
      date: debut,
      groupeId: 'g1',
    );
    await depot.marquerPresence(
      sessionId: id,
      telephoneHache: 'a' * 64,
      present: true,
    );
    if (cloturer) {
      await depot.cloturerSession(
        sessionId: id,
        fin: debut.add(const Duration(minutes: 118)),
        sequencesPrevues: 9,
        sequencesRealisees: 8,
        fidelite: 8 / 9,
        devoirRevu: true,
        evaluationQuestions: 2,
        evaluationMoyenne: 0.5,
        audioJoue: const ['m08-r01-frapper-ybb'],
      );
    }
  }

  test('une seance ouverte n entre pas dans la file', () async {
    await tenir('s1', cloturer: false);
    expect(await sync.nombreEnAttente(), 0);
  });

  test('une seance cloturee attend l envoi', () async {
    await tenir('s1');
    await tenir('s2');
    expect(await sync.nombreEnAttente(), 2);
  });

  test('envoie le paquet du contrat et vide la file', () async {
    await tenir('s1');
    final resultat = await sync.envoyer();
    expect(resultat.issue, IssueEnvoi.envoye);
    expect(resultat.seances, 1);
    expect(await sync.nombreEnAttente(), 0);

    final recu = transport.recus.single;
    expect(recu.url.toString(), '${Reglages.urlApiParDefaut}/api/sync');
    final seance = (recu.corps['seances'] as List).single as Map;
    expect(seance['dureeMinutes'], 118);
    expect(seance['presents'], ['a' * 64]);
    expect(seance['audioJoue'], ['m08-r01-frapper-ybb']);
    expect((recu.corps['groupes'] as List).single['id'], 'g1');
  });

  test('sans reseau, la file reste intacte', () async {
    await tenir('s1');
    transport.panne = true;
    expect((await sync.envoyer()).issue, IssueEnvoi.horsLigne);
    expect(await sync.nombreEnAttente(), 1);

    transport.panne = false;
    expect((await sync.envoyer()).issue, IssueEnvoi.envoye);
    expect(await sync.nombreEnAttente(), 0);
  });

  test('un refus de la plateforme ne perd rien', () async {
    await tenir('s1');
    transport.statut = 400;
    expect((await sync.envoyer()).issue, IssueEnvoi.refuse);
    expect(await sync.nombreEnAttente(), 1);
  });

  test('rien a envoyer : aucun appel reseau', () async {
    expect((await sync.envoyer()).issue, IssueEnvoi.rienAEnvoyer);
    expect(transport.recus, isEmpty);
  });

  test('une seance deja envoyee ne repart pas', () async {
    await tenir('s1');
    await sync.envoyer();
    await tenir('s2');
    await sync.envoyer();
    final ids = [
      for (final r in transport.recus)
        for (final s in r.corps['seances'] as List) s['id'],
    ];
    expect(ids, ['s1', 's2']);
  });

  test('les alertes partent avec le paquet', () async {
    await depot.leverAlerte(
      id: 'al1',
      niveau: NiveauAlerte.preoccupation,
      transmiseA: DestinataireAlerte.sante,
      commune: 'Dschang',
      groupeId: 'g1',
    );
    expect((await sync.envoyer()).issue, IssueEnvoi.envoye);
    expect(
      (transport.recus.single.corps['alertes'] as List).single['id'],
      'al1',
    );
    expect(await sync.alertesEnAttente(), isEmpty);
  });

  test(
    'envoie la cle d appareil ; une cle revoquee demande une reconnexion',
    () async {
      await tenir('s1');
      expect((await sync.envoyer()).issue, IssueEnvoi.envoye);
      expect(transport.cles.single, 'tkd_cle_de_test');
      await tenir('s2');
      transport.statut = 401;
      expect((await sync.envoyer()).issue, IssueEnvoi.cleRefusee);
      transport.statut = 403;
      expect((await sync.envoyer()).issue, IssueEnvoi.compteDesactive);
      expect(await sync.nombreEnAttente(), 1);
      await reglages.oublierConnexion();
      expect((await sync.envoyer()).issue, IssueEnvoi.nonConnecte);
    },
  );

  test('l adresse de la plateforme est configurable', () async {
    await reglages.definirUrlApi('https://exemple.cm/');
    await tenir('s1');
    await sync.envoyer();
    expect(
      transport.recus.single.url.toString(),
      'https://exemple.cm/api/sync',
    );
  });

  test('exporte un fichier sans vider la file', () async {
    await tenir('s1');
    final dossier = await Directory.systemTemp.createTemp('tokam');
    addTearDown(() => dossier.delete(recursive: true));
    final fichier = await sync.exporterFichier(dossier: dossier);
    final json = jsonDecode(await fichier.readAsString()) as Map;
    expect((json['seances'] as List).single['id'], 's1');
    expect(await sync.nombreEnAttente(), 1);
    expect((await sync.journal()).first.canal, 'fichier');
  });

  test(
    'le paquet de demonstration passe la validation de la plateforme',
    () async {
      await JeuDeDemonstration(depot, reglages).installer();
      final paquet = await sync.construirePaquet();
      expect(paquet.seances, hasLength(3));
      verifierContratPlateforme(
        jsonDecode(paquet.versTexte()) as Map<String, dynamic>,
      );
    },
  );

  test('une seance hors numerotation 1-11 reste sur l appareil', () async {
    await depot.ouvrirSession(
      id: 'intro-1',
      moduleNumero: 0,
      facilitateurRef: 'r',
      date: DateTime.utc(2026, 11, 1),
      groupeId: 'g1',
    );
    await depot.cloturerSession(
      sessionId: 'intro-1',
      fin: DateTime.utc(2026, 11, 1, 2),
      sequencesPrevues: 9,
      sequencesRealisees: 9,
      fidelite: 1,
      devoirRevu: false,
    );
    expect(await sync.nombreEnAttente(), 0);
  });

  test('produit les codes QR du paquet', () async {
    await tenir('s1');
    final codes = await sync.codesQr();
    final json = jsonDecode(CodageQr.recomposer(codes)) as Map;
    expect((json['seances'] as List).single['id'], 's1');
  });
}

/// The demonstration packet must pass the platform's validation
/// (apps/plateforme/src/lib/sync/schema.ts), or the live demo sync fails.
void verifierContratPlateforme(Map<String, dynamic> paquet) {
  final identifiant = RegExp(r'^[A-Za-z0-9._:-]{6,128}$');
  final hash = RegExp(r'^[A-Za-z0-9_-]{8,128}$');
  expect(identifiant.hasMatch(paquet['appareilId'] as String), isTrue);
  expect(hash.hasMatch(paquet['relaisId'] as String), isTrue);
  for (final s in paquet['seances'] as List) {
    final n = s['moduleNumero'];
    expect(n is int && n >= 1 && n <= 11, isTrue, reason: 'module $n');
    expect(identifiant.hasMatch(s['id'] as String), isTrue);
    expect(s['sequencesRealisees'] <= s['sequencesPrevues'], isTrue);
    expect(s['sequencesPrevues'], greaterThanOrEqualTo(1));
    for (final p in s['presents'] as List) {
      expect(hash.hasMatch(p as String), isTrue);
    }
  }
  for (final c in paquet['certificats'] as List) {
    expect(c['modulesSuivis'], inInclusiveRange(1, 11));
  }
  for (final p in paquet['participants'] as List) {
    expect(['0-2', '3-5', '6-11', '12-17'], contains(p['trancheAgeEnfant']));
    expect([
      'mere',
      'pere',
      'grand_parent',
      'tuteur',
      'autre',
    ], contains(p['role']));
  }
}
