import 'dart:async';
import 'dart:convert';
import 'dart:io';

import 'package:drift/drift.dart';
import 'package:path/path.dart' as p;
import 'package:path_provider/path_provider.dart';

import '../domain/paquet_sync.dart';
import '../domain/programme.dart';
import 'base_locale.dart';
import 'reglages.dart';

/// Transport to the platform. Abstracted so the queue and the sign-in can be
/// tested without a network, and so nothing else in the app opens a socket.
/// [cle] is the device key, sent as `Authorization: Bearer`.
abstract class TransportSync {
  Future<({int statut, String corps})> poster(
    Uri url,
    String json, {
    String? cle,
  });

  Future<({int statut, String corps})> supprimer(Uri url, {String? cle});
}

/// Plain `dart:io` client: no package, no paid service, a hard timeout so a
/// relay on a weak signal is never left waiting.
class TransportHttp implements TransportSync {
  const TransportHttp({this.delai = const Duration(seconds: 20)});

  final Duration delai;

  @override
  Future<({int statut, String corps})> poster(
    Uri url,
    String json, {
    String? cle,
  }) => _requete('POST', url, json: json, cle: cle);

  @override
  Future<({int statut, String corps})> supprimer(Uri url, {String? cle}) =>
      _requete('DELETE', url, cle: cle);

  Future<({int statut, String corps})> _requete(
    String methode,
    Uri url, {
    String? json,
    String? cle,
  }) async {
    final client = HttpClient()..connectionTimeout = delai;
    try {
      final requete = await client.openUrl(methode, url).timeout(delai);
      if (cle != null) {
        requete.headers.set(HttpHeaders.authorizationHeader, 'Bearer $cle');
      }
      if (json != null) {
        requete.headers.contentType = ContentType.json;
        requete.add(utf8.encode(json));
      }
      final reponse = await requete.close().timeout(delai);
      final corps = await reponse.transform(utf8.decoder).join().timeout(delai);
      return (statut: reponse.statusCode, corps: corps);
    } finally {
      client.close(force: true);
    }
  }
}

enum IssueEnvoi {
  envoye,
  rienAEnvoyer,
  horsLigne,
  refuse,

  /// No device key yet: the relay has not signed in.
  nonConnecte,

  /// The platform revoked the key: sign in again.
  cleRefusee,

  /// The relay's account was disabled by a supervisor.
  compteDesactive,
}

class ResultatEnvoi {
  const ResultatEnvoi(
    this.issue, {
    this.seances = 0,
    this.doublons = 0,
    this.detail = '',
  });

  final IssueEnvoi issue;
  final int seances;
  final int doublons;
  final String detail;
}

/// Outgoing queue. A closed session waits here until the platform acknowledges
/// it; nothing is ever deleted locally on send, only stamped as sent.
class DepotSync {
  DepotSync(this._base, this._reglages, {TransportSync? transport})
    : _transport = transport ?? const TransportHttp();

  final BaseLocale _base;
  final Reglages _reglages;
  final TransportSync _transport;

  /// Closed sessions not yet acknowledged. Sessions of modules outside the
  /// contract's 1-11 numbering (0, 4b) stay on the device: the platform would
  /// reject the whole packet for them.
  Future<List<SessionLigne>> seancesEnAttente() async {
    final lignes =
        await (_base.select(_base.sessions)
              ..where((s) => s.cloturee.equals(true) & s.envoyeeLe.isNull())
              ..orderBy([(s) => OrderingTerm.asc(s.horodatageLocal)]))
            .get();
    return lignes
        .where((s) => Programme.estSynchronisable(s.moduleNumero))
        .toList();
  }

  Future<List<AlerteLigne>> alertesEnAttente() =>
      (_base.select(_base.alertes)..where((a) => a.envoyeeLe.isNull())).get();

  Future<int> nombreEnAttente() async => (await seancesEnAttente()).length;

  Future<List<EnvoiLigne>> journal({int limite = 10}) =>
      (_base.select(_base.journalEnvois)
            ..orderBy([(j) => OrderingTerm.desc(j.id)])
            ..limit(limite))
          .get();

  /// Builds the delta packet: every pending session and alert, with the groups,
  /// parents and certificates they refer to.
  Future<PaquetSync> construirePaquet({DateTime? maintenant}) async {
    final seances = await seancesEnAttente();
    final alertes = await alertesEnAttente();
    final groupes = await _base.select(_base.groupes).get();
    final participants = await _base.select(_base.participants).get();
    final certificats = await _base.select(_base.certificats).get();
    final presences = await _base.select(_base.presences).get();

    final presentsParSeance = <String, List<String>>{};
    for (final presence in presences) {
      if (!presence.present) continue;
      presentsParSeance
          .putIfAbsent(presence.sessionId, () => [])
          .add(presence.telephoneHache);
    }

    final groupeParDefaut = groupes.isEmpty ? 'sans-groupe' : groupes.first.id;

    return PaquetSync(
      appareilId: await _reglages.appareilId(),
      relaisId: await _reglages.relaisId(),
      commune: await _reglages.commune(),
      envoyeLe: maintenant ?? DateTime.now(),
      groupes: [
        for (final g in groupes)
          GroupeSync(
            id: g.id,
            nom: g.nom,
            langue: g.langue,
            creeLe: DateTime.tryParse(g.creeLe) ?? DateTime.now(),
          ),
      ],
      participants: [
        for (final pa in participants)
          ParticipantSync(
            idHache: pa.telephoneHache,
            groupeId: pa.groupeId ?? groupeParDefaut,
            sexe: pa.sexe,
            role: pa.role,
            trancheAgeEnfant: pa.trancheAgeEnfant,
            langue: pa.langue,
            handicapDeclare: pa.handicapDeclare,
            inscritLe: DateTime.tryParse(pa.inscritLe) ?? DateTime.now(),
          ),
      ],
      seances: [
        for (final s in seances)
          SeanceSync(
            id: s.id,
            groupeId: s.groupeId ?? groupeParDefaut,
            moduleNumero: s.moduleNumero == s.moduleNumero.roundToDouble()
                ? s.moduleNumero.round()
                : s.moduleNumero,
            debut:
                DateTime.tryParse(s.debut ?? s.horodatageLocal) ??
                DateTime.now(),
            fin:
                DateTime.tryParse(s.fin ?? s.horodatageLocal) ?? DateTime.now(),
            dureeMinutes: s.dureeMinutes ?? 0,
            sequencesPrevues: s.sequencesPrevues ?? 0,
            sequencesRealisees: s.sequencesRealisees ?? 0,
            fidelite: s.fidelite ?? 0,
            presents: presentsParSeance[s.id] ?? const [],
            devoirRevu: s.devoirRevu ?? false,
            evaluation: s.evaluationQuestions == null
                ? null
                : EvaluationSync(
                    questions: s.evaluationQuestions!,
                    reponsesCorrectesMoyenne: s.evaluationMoyenne ?? 0,
                  ),
            audioJoue: s.audioJoue.isEmpty ? const [] : s.audioJoue.split(','),
          ),
      ],
      certificats: [
        for (final c in certificats)
          CertificatSync(
            idHache: c.telephoneHache,
            delivreLe: DateTime.tryParse(c.dateDelivrance) ?? DateTime.now(),
            modulesSuivis: c.modulesSuivis.split(',').length.clamp(1, 11),
          ),
      ],
      alertes: [
        for (final a in alertes)
          AlerteSync(
            id: a.id,
            leve: DateTime.tryParse(a.leve) ?? DateTime.now(),
            niveau: NiveauAlerte.parCode(a.niveau),
            commune: a.commune,
            transmiseA: DestinataireAlerte.parCode(a.transmiseA),
            statut: StatutAlerte.parCode(a.statut),
            delaiPriseEnChargeHeures: a.delaiPriseEnChargeHeures,
          ),
      ],
    );
  }

  /// Sends the pending packet. Any failure leaves the queue untouched: the
  /// packet is idempotent, so the next attempt simply sends it again.
  Future<ResultatEnvoi> envoyer({DateTime? maintenant}) async {
    final paquet = await construirePaquet(maintenant: maintenant);
    if (paquet.estVide) return const ResultatEnvoi(IssueEnvoi.rienAEnvoyer);
    final cle = await _reglages.cleAppareil();
    if (cle == null) return const ResultatEnvoi(IssueEnvoi.nonConnecte);

    final url = Uri.parse('${await _reglages.urlApi()}/api/sync');
    final ({int statut, String corps}) reponse;
    try {
      reponse = await _transport.poster(url, paquet.versTexte(), cle: cle);
    } catch (erreur) {
      await _journaliser('reseau', false, paquet.seances.length, '$erreur');
      return ResultatEnvoi(IssueEnvoi.horsLigne, detail: '$erreur');
    }

    if (reponse.statut == 401 || reponse.statut == 403) {
      await _journaliser(
        'reseau',
        false,
        paquet.seances.length,
        'HTTP ${reponse.statut}',
      );
      return ResultatEnvoi(
        reponse.statut == 401
            ? IssueEnvoi.cleRefusee
            : IssueEnvoi.compteDesactive,
        detail: 'HTTP ${reponse.statut}',
      );
    }
    if (reponse.statut != 200) {
      final detail = 'HTTP ${reponse.statut}';
      await _journaliser('reseau', false, paquet.seances.length, detail);
      return ResultatEnvoi(IssueEnvoi.refuse, detail: detail);
    }

    var accuse = const ReponseSync(recu: 0, doublons: 0);
    try {
      accuse = ReponseSync.depuisJson(
        jsonDecode(reponse.corps) as Map<String, dynamic>,
      );
    } catch (_) {
      // A 200 without a readable body still means the platform took the packet.
    }

    final le = (maintenant ?? DateTime.now()).toUtc().toIso8601String();
    await _base.transaction(() async {
      for (final s in paquet.seances) {
        await (_base.update(_base.sessions)..where((r) => r.id.equals(s.id)))
            .write(SessionsCompanion(envoyeeLe: Value(le)));
      }
      for (final a in paquet.alertes) {
        await (_base.update(_base.alertes)..where((r) => r.id.equals(a.id)))
            .write(AlertesCompanion(envoyeeLe: Value(le)));
      }
    });
    await _journaliser(
      'reseau',
      true,
      paquet.seances.length,
      'recu ${accuse.recu}, doublons ${accuse.doublons}',
    );
    return ResultatEnvoi(
      IssueEnvoi.envoye,
      seances: paquet.seances.length,
      doublons: accuse.doublons,
    );
  }

  /// No network at all: the packet is written to a file the relay can hand
  /// over (Bluetooth, WhatsApp once in town, a supervisor's phone). The queue
  /// is not cleared — only the platform's acknowledgement does that.
  Future<File> exporterFichier({
    Directory? dossier,
    DateTime? maintenant,
  }) async {
    final quand = maintenant ?? DateTime.now();
    final paquet = await construirePaquet(maintenant: quand);
    // Application support = Android's files dir, the one FileProvider shares.
    final racine = dossier ?? await getApplicationSupportDirectory();
    final sortie = Directory(p.join(racine.path, 'paquets'));
    await sortie.create(recursive: true);
    final horodatage = quand.toUtc().toIso8601String().replaceAll(
      RegExp(r'[:.]'),
      '-',
    );
    final fichier = File(p.join(sortie.path, 'tokam-paquet-$horodatage.json'));
    await fichier.writeAsString(paquet.versTexte(lisible: true));
    await _journaliser('fichier', true, paquet.seances.length, fichier.path);
    return fichier;
  }

  /// QR fallback: the packet split into numbered codes.
  Future<List<String>> codesQr() async {
    final paquet = await construirePaquet();
    await _journaliser('qr', true, paquet.seances.length, '');
    return CodageQr.decouper(paquet.versTexte());
  }

  Future<void> _journaliser(
    String canal,
    bool reussi,
    int seances,
    String detail,
  ) {
    return _base
        .into(_base.journalEnvois)
        .insert(
          JournalEnvoisCompanion.insert(
            le: DateTime.now().toUtc().toIso8601String(),
            canal: canal,
            reussi: reussi,
            seances: seances,
            detail: Value(detail),
          ),
        );
  }
}
