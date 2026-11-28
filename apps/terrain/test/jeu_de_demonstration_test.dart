import 'package:flutter_test/flutter_test.dart';
import 'package:terrain/data/base_locale.dart';
import 'package:terrain/data/depot_session.dart';
import 'package:terrain/data/depot_sync.dart';
import 'package:terrain/data/jeu_de_demonstration.dart';
import 'package:terrain/data/reglages.dart';
import 'package:terrain/domain/indicateurs.dart';
import 'package:terrain/domain/programme.dart';

/// The demonstration data set must tell a true story: a cycle in progress with
/// a visible sync queue, and a closed cycle where the certificate rule shows
/// both of its outcomes. If one of them disappears, the demo proves nothing.
void main() {
  late BaseLocale base;
  late DepotSession depot;
  late Reglages reglages;

  setUp(() async {
    base = BaseLocale.enMemoire();
    depot = DepotSession(base);
    reglages = Reglages(base);
    await JeuDeDemonstration(
      depot,
      reglages,
    ).installer(maintenant: DateTime(2026, 11, 28, 10));
  });

  tearDown(() => base.close());

  test('deux groupes de la Menoua, etiquetes demonstration', () async {
    final groupes = await depot.listerGroupes();
    expect(groupes.map((g) => g.commune), ['Nkong-Ni', 'Dschang']);
    expect(groupes.every((g) => g.demonstration), isTrue);
    expect(await reglages.demonstrationActive(), isTrue);
  });

  test('Foto : 20 parents, modules 1 a 7 tenus, module 8 a venir', () async {
    final ind = await depot.indicateursDuGroupe(
      JeuDeDemonstration.groupeFoto,
      cycle: Programme.numeros,
    );
    expect(ind.parentsInscrits, 20);
    expect(ind.etats[7], EtatModule.termine);
    expect(ind.etats[8], EtatModule.nonCommence);
    expect(ind.prochainModule, 8);
    expect(ind.assiduiteMoyenne, inInclusiveRange(0.6, 1.0));
    expect(ind.fideliteMoyenne, inInclusiveRange(0.7, 1.0));
  });

  test('trois seances attendent l envoi', () async {
    final sync = DepotSync(base, reglages);
    expect(await sync.nombreEnAttente(), 3);
  });

  test('Nkong-Ni : cycle complet et regle du certificat respectee', () async {
    final ind = await depot.indicateursDuGroupe(
      JeuDeDemonstration.groupeNkongNi,
      cycle: Programme.numeros,
    );
    expect(ind.tauxCompletion, 1.0);
    expect(ind.prochainModule, isNull);

    final certifies = ind.parents.where((p) => p.certifie).toList();
    final nonCertifies = ind.parents.where((p) => !p.certifie).toList();
    // Les deux issues de la regle sont visibles.
    expect(certifies, isNotEmpty);
    expect(nonCertifies, isNotEmpty);
    // Un certificat n'existe que pour un parent present a toutes les seances.
    for (final p in certifies) {
      expect(p.modulesSuivis, containsAll(Programme.numeros));
    }
    for (final p in nonCertifies) {
      expect(p.modulesSuivis.containsAll(Programme.numeros), isFalse);
    }
  });

  test('installer deux fois ne double rien', () async {
    await JeuDeDemonstration(depot, reglages).installer();
    expect(await depot.listerParticipants(), hasLength(36));
    expect(await depot.listerGroupes(), hasLength(2));
  });

  test('aucun numero de telephone en clair n est stocke', () async {
    for (final p in await depot.listerParticipants()) {
      expect(p.telephoneHache, hasLength(64));
      expect(RegExp(r'^6\d{8}$').hasMatch(p.telephoneHache), isFalse);
    }
  });
}
