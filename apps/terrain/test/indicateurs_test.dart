import 'package:flutter_test/flutter_test.dart';
import 'package:terrain/domain/indicateurs.dart';

/// Dashboard indicators. Each one is something the jury asked to see followed:
/// reach, attendance, progress through the cycle, completion, fidelity.
void main() {
  const groupe = 'g1';
  final debut = DateTime(2026, 9, 1);

  ParentResume parent(String id, {DateTime? inscrit}) =>
      ParentResume(idHache: id, groupeId: groupe, inscritLe: inscrit ?? debut);

  SeanceResume seance(
    num module, {
    required int semaine,
    required Set<String> presents,
    bool cloturee = true,
    double? fidelite = 1,
    String groupeId = groupe,
  }) => SeanceResume(
    id: 's$module-$groupeId',
    groupeId: groupeId,
    moduleNumero: module,
    date: debut.add(Duration(days: 7 * semaine)),
    presents: presents,
    cloturee: cloturee,
    fidelite: fidelite,
  );

  final parents = [parent('a'), parent('b'), parent('c'), parent('d')];

  IndicateursGroupe calculer(
    List<SeanceResume> seances, {
    Set<String> certifies = const {},
    List<ParentResume>? inscrits,
  }) => calculerIndicateurs(
    groupeId: groupe,
    cycle: const [1, 2, 3, 4],
    parents: inscrits ?? parents,
    seances: seances,
    certifies: certifies,
    alertesTransmises: 1,
  );

  group('etat des modules', () {
    test('termine, en cours, non commence', () {
      final ind = calculer([
        seance(1, semaine: 0, presents: {'a'}),
        seance(2, semaine: 1, presents: {'a'}, cloturee: false),
      ]);
      expect(ind.etats[1], EtatModule.termine);
      expect(ind.etats[2], EtatModule.enCours);
      expect(ind.etats[3], EtatModule.nonCommence);
      expect(ind.prochainModule, 2);
    });

    test('une seance cloturee l emporte sur une seance ouverte', () {
      final etat = etatDuModule(1, [
        seance(1, semaine: 0, presents: {}, cloturee: false),
        seance(1, semaine: 1, presents: {}),
      ]);
      expect(etat, EtatModule.termine);
    });

    test('taux de completion du cycle', () {
      final ind = calculer([
        seance(1, semaine: 0, presents: {'a'}),
        seance(2, semaine: 1, presents: {'a'}),
      ]);
      expect(ind.modulesTermines, 2);
      expect(ind.tauxCompletion, 0.5);
    });

    test('plus de prochain module quand le cycle est fini', () {
      final ind = calculer([
        for (var m = 1; m <= 4; m++) seance(m, semaine: m, presents: {'a'}),
      ]);
      expect(ind.prochainModule, isNull);
      expect(ind.tauxCompletion, 1);
    });
  });

  group('assiduite', () {
    test('par seance et en moyenne', () {
      final ind = calculer([
        seance(1, semaine: 0, presents: {'a', 'b', 'c', 'd'}),
        seance(2, semaine: 1, presents: {'a', 'b'}),
      ]);
      expect(ind.assiduite.map((a) => a.taux), [1.0, 0.5]);
      expect(ind.assiduiteMoyenne, 0.75);
    });

    test('un hache etranger au groupe ne gonfle pas l assiduite', () {
      final ind = calculer([
        seance(1, semaine: 0, presents: {'a', 'b', 'c', 'd', 'intrus'}),
      ]);
      expect(ind.assiduite.single.presents, 4);
      expect(ind.assiduite.single.taux, 1.0);
    });

    test('une seance ouverte ne compte pas encore', () {
      final ind = calculer([
        seance(1, semaine: 0, presents: {'a'}, cloturee: false),
      ]);
      expect(ind.assiduite, isEmpty);
      expect(ind.assiduiteMoyenne, isNull);
    });

    test('les seances d un autre groupe sont ignorees', () {
      final ind = calculer([
        seance(1, semaine: 0, presents: {'a'}, groupeId: 'autre'),
      ]);
      expect(ind.assiduite, isEmpty);
      expect(ind.etats[1], EtatModule.nonCommence);
    });
  });

  group('fidelite au guide', () {
    test('moyenne des seances cloturees seulement', () {
      final ind = calculer([
        seance(1, semaine: 0, presents: {}, fidelite: 1),
        seance(2, semaine: 1, presents: {}, fidelite: 0.5),
        seance(3, semaine: 2, presents: {}, fidelite: 0, cloturee: false),
      ]);
      expect(ind.fideliteMoyenne, 0.75);
    });

    test('absente avant la premiere seance', () {
      expect(calculer(const []).fideliteMoyenne, isNull);
    });
  });

  group('suivi par parent', () {
    test('seances suivies et modules suivis', () {
      final ind = calculer([
        seance(1, semaine: 0, presents: {'a', 'b'}),
        seance(2, semaine: 1, presents: {'a'}),
      ]);
      final a = ind.parents.firstWhere((p) => p.parent.idHache == 'a');
      final b = ind.parents.firstWhere((p) => p.parent.idHache == 'b');
      expect(a.seancesSuivies, 2);
      expect(a.modulesSuivis, {1, 2});
      expect(a.tauxPresence, 1);
      expect(b.seancesSuivies, 1);
      expect(b.seancesTenues, 2);
      expect(ind.parentsAJour, 1);
    });

    test('une seance tenue avant l inscription n est pas une absence', () {
      final tardif = parent('e', inscrit: debut.add(const Duration(days: 7)));
      final ind = calculer(
        [
          seance(1, semaine: 0, presents: {'a'}),
          seance(2, semaine: 1, presents: {'a', 'e'}),
        ],
        inscrits: [...parents, tardif],
      );
      final e = ind.parents.firstWhere((p) => p.parent.idHache == 'e');
      expect(e.seancesTenues, 1);
      expect(e.tauxPresence, 1);
    });

    test('certificats et alertes du groupe', () {
      final ind = calculer(const [], certifies: {'a', 'x'});
      expect(ind.certificats, 1);
      expect(ind.alertesTransmises, 1);
      expect(ind.parentsInscrits, 4);
    });
  });
}
