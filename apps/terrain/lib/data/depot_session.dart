import 'package:drift/drift.dart';

import '../domain/moteur_session.dart';
import 'base_locale.dart';

/// Everything a facilitator writes during and after a session.
///
/// The certificate rule lives here rather than in the UI: a certificate cannot
/// be created through any path unless the parent attended every session of the
/// cycle. A screen can be bypassed; a repository cannot.
class DepotSession {
  DepotSession(this._base);

  final BaseLocale _base;

  Future<void> enregistrerParticipant({
    required String telephoneHache,
    required String commune,
    required String trancheAgeEnfant,
    required String langue,
  }) {
    return _base
        .into(_base.participants)
        .insertOnConflictUpdate(
          ParticipantsCompanion.insert(
            telephoneHache: telephoneHache,
            commune: commune,
            trancheAgeEnfant: trancheAgeEnfant,
            langue: langue,
          ),
        );
  }

  /// Parents registered on this device, in registration order.
  Future<List<ParticipantLigne>> listerParticipants() =>
      _base.select(_base.participants).get();

  /// Maximum parents per facilitator per cycle, per the guide. Enforced by the
  /// registration screen, and stated here so the rule sits next to the data.
  static const int tailleMaxGroupe = 20;

  Future<void> ouvrirSession({
    required String id,
    required double moduleNumero,
    required String facilitateurRef,
    required DateTime date,
  }) {
    return _base
        .into(_base.sessions)
        .insertOnConflictUpdate(
          SessionsCompanion.insert(
            id: id,
            moduleNumero: moduleNumero,
            facilitateurRef: facilitateurRef,
            date: _jour(date),
            horodatageLocal: date.toUtc().toIso8601String(),
          ),
        );
  }

  /// Marks attendance. Re-marking overwrites: on a shared device the last word
  /// during the session is the right one, and delta sync resolves conflicts by
  /// last write anyway.
  Future<void> marquerPresence({
    required String sessionId,
    required String telephoneHache,
    required bool present,
    DateTime? horodatage,
  }) {
    return _base
        .into(_base.presences)
        .insertOnConflictUpdate(
          PresencesCompanion.insert(
            sessionId: sessionId,
            telephoneHache: telephoneHache,
            present: present,
            horodatageLocal: (horodatage ?? DateTime.now())
                .toUtc()
                .toIso8601String(),
          ),
        );
  }

  Future<List<PresenceLigne>> presencesDe(String sessionId) {
    return (_base.select(
      _base.presences,
    )..where((ligne) => ligne.sessionId.equals(sessionId))).get();
  }

  /// Persists the fidelity record built up by the session engine.
  Future<void> enregistrerFidelite(
    String sessionId,
    List<LigneFidelite> lignes,
  ) async {
    await _base.batch((lot) {
      lot.insertAllOnConflictUpdate(_base.lignesFidelite, [
        for (final ligne in lignes)
          LignesFideliteCompanion.insert(
            sessionId: sessionId,
            sequenceOrdre: ligne.sequenceOrdre,
            realisee: ligne.realisee,
            dureeReelleMinutes: Value(ligne.dureeReelleMinutes),
            commentaire: Value(ligne.commentaire),
          ),
      ]);
    });
  }

  /// The guide asks the facilitator to sign the attendance sheet and the
  /// fidelity control at each session. An automatic measurement does not replace
  /// a signed commitment, so the session stays unsigned until this is called.
  Future<void> signerSession(String sessionId, String signature) {
    return (_base.update(_base.sessions)
          ..where((session) => session.id.equals(sessionId)))
        .write(SessionsCompanion(signatureFacilitateur: Value(signature)));
  }

  /// Modules of the cycle this parent actually attended.
  Future<Set<num>> modulesSuivisPar(String telephoneHache) async {
    final requete =
        _base.select(_base.presences).join([
          innerJoin(
            _base.sessions,
            _base.sessions.id.equalsExp(_base.presences.sessionId),
          ),
        ])..where(
          _base.presences.telephoneHache.equals(telephoneHache) &
              _base.presences.present.equals(true),
        );

    final lignes = await requete.get();
    return lignes
        .map((ligne) => ligne.readTable(_base.sessions).moduleNumero)
        .toSet();
  }

  /// Issues a certificate, and only if every session of the cycle was attended.
  /// Returns `null` when the parent is not eligible — the caller shows which
  /// modules are missing rather than a bare refusal.
  Future<CertificatLigne?> delivrerCertificat({
    required String telephoneHache,
    required List<num> modulesDuCycle,
    required String facilitateurRef,
    DateTime? date,
  }) async {
    final suivis = await modulesSuivisPar(telephoneHache);
    if (!estEligibleAuCertificat(modulesDuCycle, suivis)) return null;

    final jour = _jour(date ?? DateTime.now());
    final ligne = CertificatsCompanion.insert(
      id: 'cert-$telephoneHache-$jour',
      telephoneHache: telephoneHache,
      modulesSuivis: modulesDuCycle.join(','),
      dateDelivrance: jour,
      facilitateurRef: facilitateurRef,
    );

    await _base.into(_base.certificats).insertOnConflictUpdate(ligne);
    return (_base.select(_base.certificats)..where(
          (certificat) => certificat.telephoneHache.equals(telephoneHache),
        ))
        .getSingle();
  }

  static String _jour(DateTime date) => date.toIso8601String().substring(0, 10);
}
