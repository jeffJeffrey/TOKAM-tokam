import 'package:flutter_test/flutter_test.dart';
import 'package:terrain/data/base_locale.dart';
import 'package:terrain/data/depot_session.dart';
import 'package:terrain/domain/moteur_session.dart';

/// The certificate rule is enforced in the repository, not in the UI. These
/// tests go through the repository precisely because that is the path no screen
/// can bypass.
void main() {
  late BaseLocale base;
  late DepotSession depot;

  final parent = 'a' * 64;
  final autreParent = 'b' * 64;
  const cycle = <num>[0, 7, 8];

  setUp(() {
    base = BaseLocale.enMemoire();
    depot = DepotSession(base);
  });

  tearDown(() => base.close());

  Future<void> inscrire(String telephoneHache) => depot.enregistrerParticipant(
    telephoneHache: telephoneHache,
    commune: 'Dschang',
    trancheAgeEnfant: '6-9',
    langue: 'ybb',
  );

  Future<void> tenirSession(
    num module, {
    required List<String> presents,
  }) async {
    final id = 'session-$module';
    await depot.ouvrirSession(
      id: id,
      moduleNumero: module.toDouble(),
      facilitateurRef: 'facilitateur-1',
      date: DateTime.utc(2026, 8, 13),
    );
    for (final telephone in presents) {
      await depot.marquerPresence(
        sessionId: id,
        telephoneHache: telephone,
        present: true,
      );
    }
  }

  group('presences', () {
    test('enregistre une presence et la relit', () async {
      await inscrire(parent);
      await tenirSession(8, presents: [parent]);

      final presences = await depot.presencesDe('session-8');
      expect(presences, hasLength(1));
      expect(presences.single.present, isTrue);
      expect(presences.single.telephoneHache, parent);
    });

    test('la derniere marque l emporte sur un appareil partage', () async {
      await inscrire(parent);
      await tenirSession(8, presents: [parent]);
      await depot.marquerPresence(
        sessionId: 'session-8',
        telephoneHache: parent,
        present: false,
      );

      final presences = await depot.presencesDe('session-8');
      expect(presences, hasLength(1));
      expect(presences.single.present, isFalse);
    });

    test('ne retient que les modules reellement suivis', () async {
      await inscrire(parent);
      await tenirSession(0, presents: [parent]);
      await tenirSession(7, presents: [parent]);
      await tenirSession(8, presents: const []);

      expect(await depot.modulesSuivisPar(parent), {0, 7});
    });
  });

  group('signature du facilitateur', () {
    test('une session est non signee tant qu on ne la signe pas', () async {
      await tenirSession(8, presents: const []);
      final session = await (base.select(
        base.sessions,
      )..where((s) => s.id.equals('session-8'))).getSingle();
      expect(session.signatureFacilitateur, isNull);
    });

    test('consigne la signature du facilitateur', () async {
      await tenirSession(8, presents: const []);
      await depot.signerSession('session-8', 'NGUEMO Marie, relais Dschang');

      final session = await (base.select(
        base.sessions,
      )..where((s) => s.id.equals('session-8'))).getSingle();
      expect(session.signatureFacilitateur, 'NGUEMO Marie, relais Dschang');
    });
  });

  group('controle de fidelite', () {
    test('persiste les lignes construites par le moteur', () async {
      await tenirSession(8, presents: const []);
      await depot.enregistrerFidelite('session-8', const [
        LigneFidelite(sequenceOrdre: 1, realisee: true, dureeReelleMinutes: 6),
        LigneFidelite(sequenceOrdre: 2, realisee: false),
      ]);

      final lignes = await base.select(base.lignesFidelite).get();
      expect(lignes, hasLength(2));
      expect(
        lignes.firstWhere((l) => l.sequenceOrdre == 1).dureeReelleMinutes,
        6,
      );
      expect(lignes.firstWhere((l) => l.sequenceOrdre == 2).realisee, isFalse);
    });

    test(
      'remplace le releve d une sequence rejouee au lieu de le doubler',
      () async {
        await tenirSession(8, presents: const []);
        await depot.enregistrerFidelite('session-8', const [
          LigneFidelite(sequenceOrdre: 1, realisee: false),
        ]);
        await depot.enregistrerFidelite('session-8', const [
          LigneFidelite(
            sequenceOrdre: 1,
            realisee: true,
            dureeReelleMinutes: 5,
          ),
        ]);

        final lignes = await base.select(base.lignesFidelite).get();
        expect(lignes, hasLength(1));
        expect(lignes.single.realisee, isTrue);
      },
    );
  });

  group('regle du certificat', () {
    test('delivre le certificat quand tout le cycle a ete suivi', () async {
      await inscrire(parent);
      for (final module in cycle) {
        await tenirSession(module, presents: [parent]);
      }

      final certificat = await depot.delivrerCertificat(
        telephoneHache: parent,
        modulesDuCycle: cycle,
        facilitateurRef: 'facilitateur-1',
        date: DateTime.utc(2026, 8, 13),
      );

      expect(certificat, isNotNull);
      expect(certificat!.modulesSuivis, '0,7,8');
    });

    test('refuse le certificat des qu une session manque', () async {
      await inscrire(parent);
      await tenirSession(0, presents: [parent]);
      await tenirSession(7, presents: [parent]);
      await tenirSession(8, presents: const []);

      final certificat = await depot.delivrerCertificat(
        telephoneHache: parent,
        modulesDuCycle: cycle,
        facilitateurRef: 'facilitateur-1',
      );

      expect(certificat, isNull);
      expect(await base.select(base.certificats).get(), isEmpty);
    });

    test('ne compte jamais la presence d un autre parent', () async {
      await inscrire(parent);
      await inscrire(autreParent);
      await tenirSession(0, presents: [parent]);
      await tenirSession(7, presents: [parent]);
      await tenirSession(8, presents: [autreParent]);

      expect(
        await depot.delivrerCertificat(
          telephoneHache: parent,
          modulesDuCycle: cycle,
          facilitateurRef: 'facilitateur-1',
        ),
        isNull,
      );
    });

    test(
      'une presence marquee puis annulee ne donne pas droit au certificat',
      () async {
        await inscrire(parent);
        for (final module in cycle) {
          await tenirSession(module, presents: [parent]);
        }
        await depot.marquerPresence(
          sessionId: 'session-8',
          telephoneHache: parent,
          present: false,
        );

        expect(
          await depot.delivrerCertificat(
            telephoneHache: parent,
            modulesDuCycle: cycle,
            facilitateurRef: 'facilitateur-1',
          ),
          isNull,
        );
      },
    );

    test('refuse le certificat sur un cycle vide', () async {
      await inscrire(parent);
      expect(
        await depot.delivrerCertificat(
          telephoneHache: parent,
          modulesDuCycle: const [],
          facilitateurRef: 'facilitateur-1',
        ),
        isNull,
      );
    });
  });

  group('protection des donnees', () {
    test('le schema ne peut porter ni nom ni donnee d enfant', () {
      final colonnes = [
        ...base.participants.$columns.map((c) => c.name),
        ...base.presences.$columns.map((c) => c.name),
        ...base.certificats.$columns.map((c) => c.name),
      ].map((nom) => nom.toLowerCase()).toList();

      for (final interdit in [
        'nom',
        'prenom',
        'photo',
        'enfant',
        'telephone_clair',
      ]) {
        expect(
          colonnes.any((colonne) => colonne == interdit),
          isFalse,
          reason: 'Colonne interdite presente : $interdit',
        );
      }
      // Le seul lien vers un parent est un hache de 64 caracteres.
      expect(colonnes, contains('telephone_hache'));
    });
  });
}
