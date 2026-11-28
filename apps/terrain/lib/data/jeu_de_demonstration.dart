import 'dart:math';

import '../domain/hachage.dart';
import '../domain/paquet_sync.dart';
import '../domain/programme.dart';
import 'depot_session.dart';
import 'reglages.dart';

/// Demonstration data set — **données de démonstration**, labelled as such on
/// every screen that shows them. Never presented as field results.
///
/// Two groups of the Menoua, so the dashboard shows both a cycle in progress and
/// a completed one:
///
/// - **Foto (Dschang)**: 20 parents, modules 1 to 7 held, module 8 next — the
///   one run live in front of the jury. The last three sessions are still
///   waiting to be sent, so the sync queue is visible.
/// - **Nkong-Ni**: 16 parents, the full cycle closed two months ago, with the
///   certificates the guide's rule allows — issued through the repository, so
///   the rule is enforced on demo data as on real data.
///
/// Phone numbers are synthetic (`6 90 xx xx 00`), hashed like real ones. There
/// is no name anywhere because the schema has no place for one.
class JeuDeDemonstration {
  const JeuDeDemonstration(this._depot, this._reglages);

  final DepotSession _depot;
  final Reglages _reglages;

  static const String groupeFoto = 'demo-groupe-foto';
  static const String groupeNkongNi = 'demo-groupe-nkong-ni';
  static const String _facilitateurRef = 'relais-demonstration';

  /// Kept for older call sites: the cycle a certificate is judged against.
  static List<num> get cycle => Programme.numeros;

  Future<bool> estInstalle() async => await _depot.groupe(groupeFoto) != null;

  Future<void> installer({DateTime? maintenant}) async {
    if (await estInstalle()) {
      await _reglages.definirDemonstration(true);
      return;
    }
    final aujourdHui = maintenant ?? DateTime.now();
    final rng = Random(2026);

    await _reglages.definirDemonstration(true);
    await _reglages.definirCommune('Dschang');
    await _reglages.definirRelais('690000001');

    // --- Groupe 1 : Foto, cycle en cours -------------------------------------
    final debutFoto = aujourdHui.subtract(const Duration(days: 7 * 9));
    await _depot.creerGroupe(
      id: groupeFoto,
      nom: 'Foto — groupe 1',
      langue: 'ybb',
      commune: 'Dschang',
      creeLe: debutFoto,
      demonstration: true,
    );
    await _reglages.definirGroupeActif(groupeFoto);

    final parentsFoto = await _inscrire(
      groupeId: groupeFoto,
      commune: 'Dschang',
      nombre: 20,
      prefixe: 10,
      inscritLe: debutFoto,
      rng: rng,
    );

    // Modules 1 to 7 held weekly; module 7 was last week.
    final dejaTenus = [
      for (final n in Programme.numeros)
        if (n < 8) n,
    ];
    const presence = [0.95, 0.9, 0.85, 0.75, 0.8, 0.8, 0.9, 0.85];
    const fidelites = [1.0, 0.89, 0.92, 0.78, 0.86, 0.9, 1.0, 0.89];
    for (var i = 0; i < dejaTenus.length; i++) {
      final jour = aujourdHui.subtract(
        Duration(days: 7 * (dejaTenus.length - i)),
      );
      await _tenir(
        groupeId: groupeFoto,
        module: dejaTenus[i],
        jour: jour,
        parents: parentsFoto,
        // Attendance dips in the rainy-season weeks and recovers.
        tauxPresence: presence[i % presence.length],
        fidelite: fidelites[i % fidelites.length],
        rng: rng,
        // The last three sessions are still waiting to be sent.
        envoyee: i < dejaTenus.length - 3,
      );
    }

    await _depot.leverAlerte(
      id: 'demo-alerte-foto-1',
      niveau: NiveauAlerte.preoccupation,
      transmiseA: DestinataireAlerte.centreSocial,
      commune: 'Dschang',
      groupeId: groupeFoto,
      le: aujourdHui.subtract(const Duration(days: 23)),
      statut: StatutAlerte.priseEnCharge,
      delaiPriseEnChargeHeures: 3,
      dejaEnvoyee: true,
    );

    // --- Groupe 2 : Nkong-Ni, cycle termine ----------------------------------
    final debutNkong = aujourdHui.subtract(const Duration(days: 7 * 22));
    await _depot.creerGroupe(
      id: groupeNkongNi,
      nom: 'Nkong-Ni — groupe 1',
      langue: 'fr',
      commune: 'Nkong-Ni',
      creeLe: debutNkong,
      demonstration: true,
    );
    final parentsNkong = await _inscrire(
      groupeId: groupeNkongNi,
      commune: 'Nkong-Ni',
      nombre: 16,
      prefixe: 30,
      inscritLe: debutNkong,
      rng: rng,
    );
    final cycleComplet = Programme.numeros;
    for (var i = 0; i < cycleComplet.length; i++) {
      await _tenir(
        groupeId: groupeNkongNi,
        module: cycleComplet[i],
        jour: debutNkong.add(Duration(days: 7 * (i + 1))),
        parents: parentsNkong,
        tauxPresence: 0.9,
        fidelite: 0.86 + (i % 3) * 0.05,
        rng: rng,
        envoyee: true,
        // The first twelve parents never missed a session.
        toujoursPresents: parentsNkong.take(12).toSet(),
      );
    }
    final finDuCycle = debutNkong.add(Duration(days: 7 * cycleComplet.length));
    for (final parent in parentsNkong) {
      await _depot.delivrerCertificat(
        telephoneHache: parent,
        modulesDuCycle: cycleComplet,
        facilitateurRef: _facilitateurRef,
        date: finDuCycle,
      );
    }
    await _depot.leverAlerte(
      id: 'demo-alerte-nkong-1',
      niveau: NiveauAlerte.dangerImmediat,
      transmiseA: DestinataireAlerte.police,
      commune: 'Nkong-Ni',
      groupeId: groupeNkongNi,
      le: debutNkong.add(const Duration(days: 40)),
      statut: StatutAlerte.close,
      delaiPriseEnChargeHeures: 1,
      dejaEnvoyee: true,
    );
  }

  Future<List<String>> _inscrire({
    required String groupeId,
    required String commune,
    required int nombre,
    required int prefixe,
    required DateTime inscritLe,
    required Random rng,
  }) async {
    const roles = [
      'mere',
      'mere',
      'mere',
      'pere',
      'pere',
      'grand_parent',
      'tuteur',
    ];
    const tranches = ['0-2', '3-5', '6-11', '6-11', '12-17'];
    const langues = ['ybb', 'ybb', 'ybb', 'fr', 'pcm'];
    final hashes = <String>[];
    for (var i = 0; i < nombre; i++) {
      final telephone = '690${prefixe + i ~/ 10}${i % 10}${(i * 7) % 10}00';
      final hash = HachageParent.prototype.hacher(telephone);
      final role = roles[rng.nextInt(roles.length)];
      await _depot.enregistrerParticipant(
        telephoneHache: hash,
        groupeId: groupeId,
        commune: commune,
        trancheAgeEnfant: tranches[rng.nextInt(tranches.length)],
        langue: langues[rng.nextInt(langues.length)],
        role: role,
        sexe: switch (role) {
          'mere' => 'F',
          'pere' => 'M',
          _ => rng.nextBool() ? 'F' : 'M',
        },
        handicapDeclare: i % 9 == 4 ? true : false,
        inscritLe: inscritLe,
      );
      hashes.add(hash);
    }
    return hashes;
  }

  Future<void> _tenir({
    required String groupeId,
    required num module,
    required DateTime jour,
    required List<String> parents,
    required double tauxPresence,
    required double fidelite,
    required Random rng,
    required bool envoyee,
    Set<String> toujoursPresents = const {},
  }) async {
    final id = 'demo-$groupeId-m$module';
    final debut = DateTime(jour.year, jour.month, jour.day, 15);
    await _depot.ouvrirSession(
      id: id,
      moduleNumero: module.toDouble(),
      facilitateurRef: _facilitateurRef,
      date: debut,
      groupeId: groupeId,
    );
    for (final parent in parents) {
      final present =
          toujoursPresents.contains(parent) || rng.nextDouble() < tauxPresence;
      await _depot.marquerPresence(
        sessionId: id,
        telephoneHache: parent,
        present: present,
        horodatage: debut,
      );
    }
    const prevues = 9;
    final realisees = (fidelite * prevues).round().clamp(0, prevues);
    await _depot.cloturerSession(
      sessionId: id,
      fin: debut.add(Duration(minutes: 110 + rng.nextInt(20))),
      sequencesPrevues: prevues,
      sequencesRealisees: realisees,
      fidelite: realisees / prevues,
      devoirRevu: module != 1,
      evaluationQuestions: 2,
      evaluationMoyenne: 0.6 + rng.nextInt(35) / 100,
    );
    await _depot.signerSession(id, 'Relais de démonstration');
    if (envoyee) {
      await _depot.marquerEnvoyee(id, debut.add(const Duration(days: 2)));
    }
  }
}
