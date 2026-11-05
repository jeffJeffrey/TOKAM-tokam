import 'package:flutter_test/flutter_test.dart';
import 'package:terrain/data/base_locale.dart';
import 'package:terrain/data/depot_session.dart';
import 'package:terrain/data/jeu_de_demonstration.dart';
import 'package:terrain/domain/hachage.dart';

/// The demonstration must show both halves of the certificate rule. If this
/// test goes green-on-one-outcome, the demo silently stops proving anything.
void main() {
  late BaseLocale base;
  late DepotSession depot;

  final premier = HachageParent.prototype.hacher('699001122');
  final second = HachageParent.prototype.hacher('677889900');

  setUp(() async {
    base = BaseLocale.enMemoire();
    depot = DepotSession(base);
    await JeuDeDemonstration(depot).installer();
  });

  tearDown(() => base.close());

  Future<void> tenirLeModule8({required List<String> presents}) async {
    await depot.ouvrirSession(
      id: 'm8-test',
      moduleNumero: 8,
      facilitateurRef: 'facilitateur-demonstration',
      date: DateTime.utc(2026, 8, 14),
    );
    for (final telephone in presents) {
      await depot.marquerPresence(
        sessionId: 'm8-test',
        telephoneHache: telephone,
        present: true,
      );
    }
  }

  test('inscrit deux parents', () async {
    expect(await depot.listerParticipants(), hasLength(2));
  });

  test('le premier parent a bien suivi le module 7, pas le second', () async {
    expect(await depot.modulesSuivisPar(premier), {7});
    expect(await depot.modulesSuivisPar(second), isEmpty);
  });

  test('la seance de demonstration est signee', () async {
    final session = await (base.select(
      base.sessions,
    )..where((s) => s.id.equals('m7-demonstration'))).getSingle();
    expect(session.signatureFacilitateur, isNotNull);
  });

  test('produit un certificat pour le parent assidu', () async {
    await tenirLeModule8(presents: [premier, second]);
    final certificat = await depot.delivrerCertificat(
      telephoneHache: premier,
      modulesDuCycle: JeuDeDemonstration.cycle,
      facilitateurRef: 'facilitateur-demonstration',
    );
    expect(certificat, isNotNull);
    expect(certificat!.modulesSuivis, '7,8');
  });

  test('refuse le certificat au parent absent au module 7', () async {
    await tenirLeModule8(presents: [premier, second]);
    expect(
      await depot.delivrerCertificat(
        telephoneHache: second,
        modulesDuCycle: JeuDeDemonstration.cycle,
        facilitateurRef: 'facilitateur-demonstration',
      ),
      isNull,
    );
  });

  test('la demonstration montre bien les deux issues', () async {
    await tenirLeModule8(presents: [premier, second]);
    final resultats = <bool>[];
    for (final telephone in [premier, second]) {
      final certificat = await depot.delivrerCertificat(
        telephoneHache: telephone,
        modulesDuCycle: JeuDeDemonstration.cycle,
        facilitateurRef: 'facilitateur-demonstration',
      );
      resultats.add(certificat != null);
    }
    expect(resultats, [true, false]);
  });
}
