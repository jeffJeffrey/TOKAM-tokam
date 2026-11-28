import 'dart:async';

import 'package:flutter/foundation.dart';

import '../../domain/module.dart';
import '../../domain/moteur_session.dart';

/// Drives one live session: where the facilitator is, and how long they have
/// been there.
///
/// The clock is injected as an explicit `avancerDe()` call rather than read from
/// the system, so the whole timing behaviour is testable without waiting.
class VueModeleSession extends ChangeNotifier {
  VueModeleSession({required this.module});

  final Module module;

  int _ordreCourant = 1;
  Duration _ecoule = Duration.zero;
  bool _enMarche = false;
  Timer? _minuterie;

  /// Fidelity record built up as the session runs. A sequence is marked as
  /// carried out only when the facilitator leaves it forward, never on entry.
  final Map<int, LigneFidelite> _fidelite = {};

  /// Human recordings actually played during the session, for the sync packet.
  final List<String> _audioJoue = [];
  List<String> get audioJoue => List.unmodifiable(_audioJoue);

  void noterAudioJoue(String segment) {
    if (!_audioJoue.contains(segment)) _audioJoue.add(segment);
  }

  int get sequencesRealisees =>
      _fidelite.values.where((ligne) => ligne.realisee).length;

  int get ordreCourant => _ordreCourant;
  Duration get ecoule => _ecoule;
  bool get enMarche => _enMarche;

  Sequence get sequenceCourante => sequenceAt(module, _ordreCourant)!;
  bool get estDerniere => estDerniereSequence(module, _ordreCourant);
  bool get estPremiere => _ordreCourant <= 1;
  int get nombreDeSequences => module.sequences.length;

  List<LigneFidelite> get lignesFidelite =>
      _fidelite.values.toList()
        ..sort((a, b) => a.sequenceOrdre.compareTo(b.sequenceOrdre));

  double get tauxFideliteCourant => tauxFidelite(module, lignesFidelite);

  /// Prescribed duration of the current sequence, `null` while the official
  /// timing is missing. The UI then shows a stopwatch instead of a countdown —
  /// it does not invent a target.
  Duration? get dureePrescrite {
    final minutes = sequenceCourante.dureeMinutes;
    return minutes == null ? null : Duration(minutes: minutes);
  }

  /// Time left, `null` when there is no prescribed duration. Goes negative-safe:
  /// an overrun clamps at zero and is signalled by [enDepassement].
  Duration? get restant {
    final prescrite = dureePrescrite;
    if (prescrite == null) return null;
    final reste = prescrite - _ecoule;
    return reste.isNegative ? Duration.zero : reste;
  }

  bool get enDepassement {
    final prescrite = dureePrescrite;
    return prescrite != null && _ecoule > prescrite;
  }

  /// Progress within the session, sequence-wise. Used for the top bar.
  double get avancement => _ordreCourant / nombreDeSequences;

  void demarrer() {
    if (_enMarche) return;
    _enMarche = true;
    _minuterie = Timer.periodic(
      const Duration(seconds: 1),
      (_) => avancerDe(const Duration(seconds: 1)),
    );
    notifyListeners();
  }

  void suspendre() {
    if (!_enMarche) return;
    _enMarche = false;
    _minuterie?.cancel();
    _minuterie = null;
    notifyListeners();
  }

  /// Advances the elapsed time. Called by the periodic timer in production and
  /// directly by the tests.
  void avancerDe(Duration delta) {
    _ecoule += delta;
    notifyListeners();
  }

  void allerA(int ordre) {
    final cible = sequenceAt(module, ordre);
    if (cible == null) return;
    _ordreCourant = ordre;
    _ecoule = Duration.zero;
    notifyListeners();
  }

  /// Moves on, recording the sequence just left as carried out along with how
  /// long it actually took. That record is the fidelity control the guide asks
  /// the facilitator to sign, filled in without extra typing.
  void suivante() {
    if (estDerniere) return;
    _consignerSequenceCourante(realisee: true);
    allerA(_ordreCourant + 1);
  }

  void precedente() {
    if (estPremiere) return;
    allerA(_ordreCourant - 1);
  }

  /// Explicitly skips the current sequence. Recorded as not carried out: an
  /// honest fidelity rate is the point of the indicator.
  void passer() {
    _consignerSequenceCourante(realisee: false);
    if (!estDerniere) allerA(_ordreCourant + 1);
  }

  /// Closes the last sequence, at the end of the session.
  void terminer() => _consignerSequenceCourante(realisee: true);

  void _consignerSequenceCourante({required bool realisee}) {
    _fidelite[_ordreCourant] = LigneFidelite(
      sequenceOrdre: _ordreCourant,
      realisee: realisee,
      dureeReelleMinutes: realisee ? (_ecoule.inSeconds / 60).round() : null,
    );
  }

  @override
  void dispose() {
    _minuterie?.cancel();
    super.dispose();
  }
}
