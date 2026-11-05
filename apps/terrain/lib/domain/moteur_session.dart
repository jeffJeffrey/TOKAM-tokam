import 'module.dart';

/// Session engine — Dart port of `packages/core/src/moteur-session.ts`.
///
/// Pure by design: no I/O, no clock, no database. The TypeScript tests are the
/// reference specification; the cases are replayed here in `flutter test`.
class Minutage {
  const Minutage({
    required this.cumulMinutes,
    required this.totalAnnonceMinutes,
    required this.sequencesSansDuree,
  });

  final int cumulMinutes;
  final int totalAnnonceMinutes;
  final List<int> sequencesSansDuree;

  bool get coherent =>
      sequencesSansDuree.isEmpty && cumulMinutes == totalAnnonceMinutes;
}

/// Fidelity line, filled in by the facilitator during the session.
class LigneFidelite {
  const LigneFidelite({
    required this.sequenceOrdre,
    required this.realisee,
    this.dureeReelleMinutes,
    this.commentaire,
  });

  final int sequenceOrdre;
  final bool realisee;
  final int? dureeReelleMinutes;
  final String? commentaire;
}

List<Sequence> sequencesOrdonnees(Module module) =>
    List<Sequence>.from(module.sequences)
      ..sort((a, b) => a.ordre.compareTo(b.ordre));

Sequence? sequenceAt(Module module, int ordre) {
  for (final sequence in module.sequences) {
    if (sequence.ordre == ordre) return sequence;
  }
  return null;
}

Sequence? sequenceSuivante(Module module, int ordreCourant) =>
    sequenceAt(module, ordreCourant + 1);

Sequence? sequencePrecedente(Module module, int ordreCourant) =>
    ordreCourant <= 1 ? null : sequenceAt(module, ordreCourant - 1);

bool estDerniereSequence(Module module, int ordreCourant) =>
    sequenceSuivante(module, ordreCourant) == null;

/// Compares the sum of sequence timings against the total announced by the
/// guide. A mismatch is surfaced, never silently corrected.
Minutage verifierMinutage(Module module) {
  final sansDuree =
      module.sequences
          .where((sequence) => sequence.dureeMinutes == null)
          .map((sequence) => sequence.ordre)
          .toList()
        ..sort();

  final cumul = module.sequences.fold<int>(
    0,
    (total, sequence) => total + (sequence.dureeMinutes ?? 0),
  );

  return Minutage(
    cumulMinutes: cumul,
    totalAnnonceMinutes: module.dureeTotaleMinutes,
    sequencesSansDuree: sansDuree,
  );
}

/// Minutes elapsed from the start of the session to the start of a sequence.
/// `null` when an upstream timing is still missing — the engine does not guess.
int? minuteDeDebut(Module module, int ordre) {
  final precedentes = sequencesOrdonnees(
    module,
  ).where((sequence) => sequence.ordre < ordre);
  if (precedentes.any((sequence) => sequence.dureeMinutes == null)) return null;
  return precedentes.fold<int>(
    0,
    (total, sequence) => total + (sequence.dureeMinutes ?? 0),
  );
}

/// Share of prescribed sequences actually carried out, in [0, 1].
/// Lines about sequences absent from the module are ignored, and a duplicated
/// line counts once: a sloppy record must never inflate the indicator.
double tauxFidelite(Module module, List<LigneFidelite> lignes) {
  final ordresDuModule = module.sequences.map((s) => s.ordre).toSet();
  final realisees = lignes
      .where(
        (ligne) =>
            ligne.realisee && ordresDuModule.contains(ligne.sequenceOrdre),
      )
      .map((ligne) => ligne.sequenceOrdre)
      .toSet();
  return realisees.length / ordresDuModule.length;
}

/// Sequences prescribed by the module but not carried out.
List<int> sequencesOmises(Module module, List<LigneFidelite> lignes) {
  final realisees = lignes
      .where((ligne) => ligne.realisee)
      .map((ligne) => ligne.sequenceOrdre)
      .toSet();
  return sequencesOrdonnees(module)
      .where((sequence) => !realisees.contains(sequence.ordre))
      .map((sequence) => sequence.ordre)
      .toList();
}

/// Certificate rule, straight from the guide: a parent is eligible only if they
/// attended *every* session of the cycle. No partial certificate, no threshold.
bool estEligibleAuCertificat(
  Iterable<num> modulesDuCycle,
  Set<num> modulesSuivis,
) {
  final cycle = modulesDuCycle.toList();
  if (cycle.isEmpty) return false;
  return cycle.every(modulesSuivis.contains);
}
