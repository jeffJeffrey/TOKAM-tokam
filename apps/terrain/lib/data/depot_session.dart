import 'package:drift/drift.dart';

import '../domain/indicateurs.dart';
import '../domain/moteur_session.dart';
import '../domain/paquet_sync.dart';
import 'base_locale.dart';

/// Everything a facilitator writes during and after a session.
///
/// The certificate rule lives here rather than in the UI: a certificate cannot
/// be created through any path unless the parent attended every session of the
/// cycle. A screen can be bypassed; a repository cannot.
class DepotSession {
  DepotSession(this._base);

  final BaseLocale _base;

  BaseLocale get base => _base;

  // ---------------------------------------------------------------- groupes

  Future<void> creerGroupe({
    required String id,
    required String nom,
    required String langue,
    required String commune,
    DateTime? creeLe,
    bool demonstration = false,
  }) {
    return _base
        .into(_base.groupes)
        .insertOnConflictUpdate(
          GroupesCompanion.insert(
            id: id,
            nom: nom,
            langue: langue,
            commune: commune,
            creeLe: (creeLe ?? DateTime.now()).toUtc().toIso8601String(),
            demonstration: Value(demonstration),
          ),
        );
  }

  Future<List<GroupeLigne>> listerGroupes() => (_base.select(
    _base.groupes,
  )..orderBy([(g) => OrderingTerm.asc(g.creeLe)])).get();

  Future<GroupeLigne?> groupe(String id) => (_base.select(
    _base.groupes,
  )..where((g) => g.id.equals(id))).getSingleOrNull();

  // ----------------------------------------------------------- participants

  Future<void> enregistrerParticipant({
    required String telephoneHache,
    required String commune,
    required String trancheAgeEnfant,
    required String langue,
    String? groupeId,
    String? sexe,
    String role = 'autre',
    bool? handicapDeclare,
    DateTime? inscritLe,
  }) {
    return _base
        .into(_base.participants)
        .insertOnConflictUpdate(
          ParticipantsCompanion.insert(
            telephoneHache: telephoneHache,
            commune: commune,
            trancheAgeEnfant: trancheAgeEnfant,
            langue: langue,
            groupeId: Value(groupeId),
            sexe: Value(sexe),
            role: Value(role),
            handicapDeclare: Value(handicapDeclare),
            inscritLe: Value(
              (inscritLe ?? DateTime.now()).toUtc().toIso8601String(),
            ),
          ),
        );
  }

  /// Parents registered on this device, in registration order. With
  /// [groupeId], only that group's parents.
  Future<List<ParticipantLigne>> listerParticipants({String? groupeId}) {
    final requete = _base.select(_base.participants)
      ..orderBy([(p) => OrderingTerm.asc(p.inscritLe)]);
    if (groupeId != null) {
      requete.where((p) => p.groupeId.equals(groupeId));
    }
    return requete.get();
  }

  /// Maximum parents per facilitator per cycle, per the guide. Enforced by the
  /// registration screen, and stated here so the rule sits next to the data.
  static const int tailleMaxGroupe = 20;

  /// Opens a session, or reopens it when it already exists: reopening keeps
  /// what was already recorded instead of wiping a session in progress.
  Future<void> ouvrirSession({
    required String id,
    required double moduleNumero,
    required String facilitateurRef,
    required DateTime date,
    String? groupeId,
  }) async {
    final existante = await session(id);
    if (existante != null) return;
    await _base
        .into(_base.sessions)
        .insert(
          SessionsCompanion.insert(
            id: id,
            moduleNumero: moduleNumero,
            facilitateurRef: facilitateurRef,
            date: _jour(date),
            horodatageLocal: date.toUtc().toIso8601String(),
            groupeId: Value(groupeId),
            debut: Value(date.toUtc().toIso8601String()),
          ),
        );
  }

  /// Stamps a session as acknowledged by the platform.
  Future<void> marquerEnvoyee(String sessionId, DateTime le) =>
      (_base.update(
        _base.sessions,
      )..where((s) => s.id.equals(sessionId))).write(
        SessionsCompanion(envoyeeLe: Value(le.toUtc().toIso8601String())),
      );

  Future<SessionLigne?> session(String id) => (_base.select(
    _base.sessions,
  )..where((s) => s.id.equals(id))).getSingleOrNull();

  /// Open session of this module for this group, if one was started and not
  /// closed — the relay continues it rather than starting a second one.
  Future<SessionLigne?> sessionOuverte(String groupeId, num module) async {
    final ouvertes =
        await (_base.select(_base.sessions)..where(
              (s) =>
                  s.groupeId.equals(groupeId) &
                  s.moduleNumero.equals(module.toDouble()) &
                  s.cloturee.equals(false),
            ))
            .get();
    return ouvertes.isEmpty ? null : ouvertes.last;
  }

  Future<List<SessionLigne>> listerSessions({String? groupeId}) {
    final requete = _base.select(_base.sessions)
      ..orderBy([(s) => OrderingTerm.asc(s.horodatageLocal)]);
    if (groupeId != null) requete.where((s) => s.groupeId.equals(groupeId));
    return requete.get();
  }

  /// Records what happened, as measured by the session engine, and closes the
  /// session: from now on it waits in the outgoing sync queue.
  Future<void> cloturerSession({
    required String sessionId,
    required DateTime fin,
    required int sequencesPrevues,
    required int sequencesRealisees,
    required double fidelite,
    required bool devoirRevu,
    int? evaluationQuestions,
    double? evaluationMoyenne,
    List<String> audioJoue = const [],
  }) async {
    final existante = await session(sessionId);
    final debut = DateTime.tryParse(existante?.debut ?? '') ?? fin;
    final duree = fin.difference(debut).inMinutes;
    await (_base.update(
      _base.sessions,
    )..where((s) => s.id.equals(sessionId))).write(
      SessionsCompanion(
        fin: Value(fin.toUtc().toIso8601String()),
        dureeMinutes: Value(duree < 0 ? 0 : duree),
        sequencesPrevues: Value(sequencesPrevues),
        sequencesRealisees: Value(sequencesRealisees),
        fidelite: Value(fidelite),
        devoirRevu: Value(devoirRevu),
        evaluationQuestions: Value(evaluationQuestions),
        evaluationMoyenne: Value(evaluationMoyenne),
        audioJoue: Value(audioJoue.join(',')),
        cloturee: const Value(true),
        envoyeeLe: const Value(null),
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

  Future<List<PresenceLigne>> toutesLesPresences() =>
      _base.select(_base.presences).get();

  Future<List<CertificatLigne>> listerCertificats() =>
      _base.select(_base.certificats).get();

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

  // ---------------------------------------------------------------- alertes

  /// Records that the relay alerted a human. The app never answers an alert by
  /// itself: this row only feeds the follow-up indicators.
  Future<void> leverAlerte({
    required String id,
    required NiveauAlerte niveau,
    required DestinataireAlerte transmiseA,
    required String commune,
    String? groupeId,
    DateTime? le,
    StatutAlerte statut = StatutAlerte.transmise,
    int? delaiPriseEnChargeHeures,
    bool dejaEnvoyee = false,
  }) {
    final quand = (le ?? DateTime.now()).toUtc().toIso8601String();
    return _base
        .into(_base.alertes)
        .insertOnConflictUpdate(
          AlertesCompanion.insert(
            id: id,
            leve: quand,
            niveau: niveau.code,
            commune: commune,
            transmiseA: transmiseA.code,
            statut: statut.code,
            groupeId: Value(groupeId),
            delaiPriseEnChargeHeures: Value(delaiPriseEnChargeHeures),
            envoyeeLe: Value(dejaEnvoyee ? quand : null),
          ),
        );
  }

  Future<List<AlerteLigne>> listerAlertes({String? groupeId}) {
    final requete = _base.select(_base.alertes);
    if (groupeId != null) requete.where((a) => a.groupeId.equals(groupeId));
    return requete.get();
  }

  // ------------------------------------------------------------ indicateurs

  /// Everything the relay dashboard shows for one group, computed on the
  /// device from local records only.
  Future<IndicateursGroupe> indicateursDuGroupe(
    String groupeId, {
    required List<num> cycle,
  }) async {
    final parents = await listerParticipants(groupeId: groupeId);
    final sessions = await listerSessions(groupeId: groupeId);
    final presences = await toutesLesPresences();
    final certificats = await listerCertificats();
    final alertes = await listerAlertes(groupeId: groupeId);

    final presentsParSession = <String, Set<String>>{};
    for (final presence in presences) {
      if (!presence.present) continue;
      presentsParSession
          .putIfAbsent(presence.sessionId, () => <String>{})
          .add(presence.telephoneHache);
    }

    return calculerIndicateurs(
      groupeId: groupeId,
      cycle: cycle,
      parents: [
        for (final p in parents)
          ParentResume(
            idHache: p.telephoneHache,
            groupeId: groupeId,
            inscritLe:
                DateTime.tryParse(p.inscritLe)?.toLocal() ?? DateTime(2000),
            trancheAgeEnfant: p.trancheAgeEnfant,
            langue: p.langue,
          ),
      ],
      seances: [
        for (final s in sessions)
          SeanceResume(
            id: s.id,
            groupeId: groupeId,
            moduleNumero: _numero(s.moduleNumero),
            date: DateTime.tryParse(s.date) ?? DateTime(2000),
            presents: presentsParSession[s.id] ?? const {},
            cloturee: s.cloturee,
            fidelite: s.fidelite,
            envoyee: s.envoyeeLe != null,
          ),
      ],
      certifies: {for (final c in certificats) c.telephoneHache},
      alertesTransmises: alertes.length,
    );
  }

  /// `8.0` → `8`, `4.5` stays `4.5`: module numbers are stored as reals.
  static num _numero(double valeur) =>
      valeur == valeur.roundToDouble() ? valeur.round() : valeur;

  static String _jour(DateTime date) => date.toIso8601String().substring(0, 10);
}
