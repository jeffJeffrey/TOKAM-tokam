/// Relay dashboard indicators, computed on the device from local records.
///
/// Pure on purpose, like the session engine: no database, no clock. The
/// repository turns SQLite rows into these plain values, and everything the
/// relay sees on the dashboard is derived here — so it is covered by tests and
/// computed the same way the platform aggregates it.
library;

/// A session as the dashboard sees it.
class SeanceResume {
  const SeanceResume({
    required this.id,
    required this.groupeId,
    required this.moduleNumero,
    required this.date,
    required this.presents,
    required this.cloturee,
    this.fidelite,
    this.envoyee = false,
  });

  final String id;
  final String groupeId;
  final num moduleNumero;
  final DateTime date;

  /// Hashed identifiers of the parents marked present.
  final Set<String> presents;

  /// Signed and closed by the facilitator. An open session is "in progress".
  final bool cloturee;

  /// Share of prescribed sequences carried out, `null` until the session ends.
  final double? fidelite;
  final bool envoyee;
}

/// A registered parent. No name, no child data beyond what the sync contract
/// allows: the dashboard has nothing else to show because nothing else exists.
class ParentResume {
  const ParentResume({
    required this.idHache,
    required this.groupeId,
    required this.inscritLe,
    this.trancheAgeEnfant,
    this.langue,
  });

  final String idHache;
  final String groupeId;
  final DateTime inscritLe;
  final String? trancheAgeEnfant;
  final String? langue;
}

enum EtatModule { nonCommence, enCours, termine }

/// Attendance at one closed session.
class AssiduiteSeance {
  const AssiduiteSeance({
    required this.seance,
    required this.presents,
    required this.inscrits,
  });

  final SeanceResume seance;
  final int presents;
  final int inscrits;

  double get taux => inscrits == 0 ? 0 : presents / inscrits;
}

/// What a single parent has followed.
class SuiviParent {
  const SuiviParent({
    required this.parent,
    required this.seancesSuivies,
    required this.seancesTenues,
    required this.modulesSuivis,
    required this.certifie,
  });

  final ParentResume parent;
  final int seancesSuivies;

  /// Closed sessions of the group since the parent registered.
  final int seancesTenues;
  final Set<num> modulesSuivis;
  final bool certifie;

  double get tauxPresence =>
      seancesTenues == 0 ? 0 : seancesSuivies / seancesTenues;
}

class IndicateursGroupe {
  const IndicateursGroupe({
    required this.parentsInscrits,
    required this.assiduite,
    required this.etats,
    required this.fideliteMoyenne,
    required this.certificats,
    required this.alertesTransmises,
    required this.parents,
    required this.cycle,
  });

  final int parentsInscrits;

  /// Closed sessions, oldest first.
  final List<AssiduiteSeance> assiduite;

  /// State of each module of the cycle, in cycle order.
  final Map<num, EtatModule> etats;

  /// Mean fidelity over closed sessions, `null` when none is closed yet.
  final double? fideliteMoyenne;
  final int certificats;
  final int alertesTransmises;
  final List<SuiviParent> parents;
  final List<num> cycle;

  int get modulesTermines =>
      etats.values.where((etat) => etat == EtatModule.termine).length;

  /// Share of the cycle's modules the group has completed.
  double get tauxCompletion =>
      cycle.isEmpty ? 0 : modulesTermines / cycle.length;

  /// Mean attendance over closed sessions, `null` before the first one.
  double? get assiduiteMoyenne {
    if (assiduite.isEmpty) return null;
    final somme = assiduite.fold<double>(0, (total, a) => total + a.taux);
    return somme / assiduite.length;
  }

  /// Parents who attended every closed session so far: still on track for the
  /// certificate, which the guide reserves to those who followed every session.
  int get parentsAJour => parents
      .where((p) => p.seancesTenues > 0 && p.seancesSuivies == p.seancesTenues)
      .length;

  /// Next module to run: the first one of the cycle that is not finished.
  num? get prochainModule {
    for (final numero in cycle) {
      if (etats[numero] != EtatModule.termine) return numero;
    }
    return null;
  }
}

/// State of a module for a group: finished once a session of it was closed,
/// in progress while a session is open, not started otherwise.
EtatModule etatDuModule(num module, Iterable<SeanceResume> seances) {
  var enCours = false;
  for (final seance in seances) {
    if (seance.moduleNumero != module) continue;
    if (seance.cloturee) return EtatModule.termine;
    enCours = true;
  }
  return enCours ? EtatModule.enCours : EtatModule.nonCommence;
}

IndicateursGroupe calculerIndicateurs({
  required String groupeId,
  required List<num> cycle,
  required Iterable<ParentResume> parents,
  required Iterable<SeanceResume> seances,
  Set<String> certifies = const {},
  int alertesTransmises = 0,
}) {
  final duGroupe = parents.where((p) => p.groupeId == groupeId).toList();
  final seancesDuGroupe = seances.where((s) => s.groupeId == groupeId).toList()
    ..sort((a, b) => a.date.compareTo(b.date));
  final cloturees = seancesDuGroupe.where((s) => s.cloturee).toList();
  final inscrits = duGroupe.map((p) => p.idHache).toSet();

  final assiduite = [
    for (final seance in cloturees)
      AssiduiteSeance(
        seance: seance,
        // Only registered parents of this group count: a stray hash must not
        // push attendance above 100 %.
        presents: seance.presents.intersection(inscrits).length,
        inscrits: inscrits.length,
      ),
  ];

  final fidelites = [
    for (final seance in cloturees)
      if (seance.fidelite != null) seance.fidelite!,
  ];

  final suivis = [
    for (final parent in duGroupe)
      _suiviDe(parent, cloturees, certifies.contains(parent.idHache)),
  ];

  return IndicateursGroupe(
    parentsInscrits: duGroupe.length,
    assiduite: assiduite,
    etats: {
      for (final numero in cycle) numero: etatDuModule(numero, seancesDuGroupe),
    },
    fideliteMoyenne: fidelites.isEmpty
        ? null
        : fidelites.reduce((a, b) => a + b) / fidelites.length,
    certificats: duGroupe.where((p) => certifies.contains(p.idHache)).length,
    alertesTransmises: alertesTransmises,
    parents: suivis,
    cycle: cycle,
  );
}

SuiviParent _suiviDe(
  ParentResume parent,
  List<SeanceResume> cloturees,
  bool certifie,
) {
  // A session held before the parent joined is not an absence. Compared by
  // calendar day: a parent registered on the morning of a session attended it.
  final jourInscription = DateTime(
    parent.inscritLe.year,
    parent.inscritLe.month,
    parent.inscritLe.day,
  );
  final tenues = cloturees
      .where((s) => !s.date.isBefore(jourInscription))
      .toList();
  final suivies = cloturees
      .where((s) => s.presents.contains(parent.idHache))
      .toList();
  return SuiviParent(
    parent: parent,
    seancesSuivies: suivies.length,
    seancesTenues: tenues.length < suivies.length
        ? suivies.length
        : tenues.length,
    modulesSuivis: {for (final s in suivies) s.moduleNumero},
    certifie: certifie,
  );
}
