import 'dart:convert';
import 'dart:io' show gzip;
import 'dart:math';

/// Delta sync packet, Terrain → Plateforme (scratchpad CONTRAT-SYNC.md, v1).
///
/// Pure value objects and JSON mapping only. Nothing here identifies a child:
/// a parent is a salted hash, a sex, a role, a child age bracket, a language
/// and a self-declared disability flag without detail. Idempotent by design:
/// every session and alert carries a UUID generated on the device, so sending
/// the same packet twice doubles nothing on the platform.
const int versionContratSync = 1;

class GroupeSync {
  const GroupeSync({
    required this.id,
    required this.nom,
    required this.langue,
    required this.creeLe,
  });

  final String id;
  final String nom;
  final String langue;
  final DateTime creeLe;

  Map<String, Object?> versJson() => {
    'id': id,
    'nom': nom,
    'langue': langue,
    'creeLe': _iso(creeLe),
  };
}

class ParticipantSync {
  const ParticipantSync({
    required this.idHache,
    required this.groupeId,
    required this.sexe,
    required this.role,
    required this.trancheAgeEnfant,
    required this.langue,
    required this.handicapDeclare,
    required this.inscritLe,
  });

  final String idHache;
  final String groupeId;

  /// `F`, `M` or `null` when not declared.
  final String? sexe;
  final String role;
  final String trancheAgeEnfant;
  final String langue;
  final bool? handicapDeclare;
  final DateTime inscritLe;

  Map<String, Object?> versJson() => {
    'idHache': idHache,
    'groupeId': groupeId,
    'sexe': sexe,
    'role': role,
    'trancheAgeEnfant': trancheAgeEnfant,
    'langue': langue,
    'handicapDeclare': handicapDeclare,
    'inscritLe': _iso(inscritLe),
  };
}

class EvaluationSync {
  const EvaluationSync({
    required this.questions,
    required this.reponsesCorrectesMoyenne,
  });

  final int questions;
  final double reponsesCorrectesMoyenne;

  Map<String, Object?> versJson() => {
    'questions': questions,
    'reponsesCorrectesMoyenne': _borne(reponsesCorrectesMoyenne),
  };
}

class SeanceSync {
  const SeanceSync({
    required this.id,
    required this.groupeId,
    required this.moduleNumero,
    required this.debut,
    required this.fin,
    required this.dureeMinutes,
    required this.sequencesPrevues,
    required this.sequencesRealisees,
    required this.fidelite,
    required this.presents,
    required this.devoirRevu,
    this.evaluation,
    this.audioJoue = const [],
  });

  final String id;
  final String groupeId;
  final num moduleNumero;
  final DateTime debut;
  final DateTime fin;
  final int dureeMinutes;
  final int sequencesPrevues;
  final int sequencesRealisees;
  final double fidelite;
  final List<String> presents;
  final bool devoirRevu;
  final EvaluationSync? evaluation;
  final List<String> audioJoue;

  Map<String, Object?> versJson() => {
    'id': id,
    'groupeId': groupeId,
    'moduleNumero': moduleNumero,
    'debut': _iso(debut),
    'fin': _iso(fin),
    'dureeMinutes': dureeMinutes,
    'sequencesPrevues': sequencesPrevues,
    'sequencesRealisees': sequencesRealisees,
    'fidelite': _borne(fidelite),
    'presents': presents,
    'devoirRevu': devoirRevu,
    'evaluation': evaluation?.versJson(),
    'audioJoue': audioJoue,
  };
}

class CertificatSync {
  const CertificatSync({
    required this.idHache,
    required this.delivreLe,
    required this.modulesSuivis,
  });

  final String idHache;
  final DateTime delivreLe;
  final int modulesSuivis;

  Map<String, Object?> versJson() => {
    'idHache': idHache,
    'delivreLe': _iso(delivreLe),
    'modulesSuivis': modulesSuivis,
  };
}

enum NiveauAlerte {
  dangerImmediat('danger_immediat'),
  preoccupation('preoccupation');

  const NiveauAlerte(this.code);
  final String code;

  static NiveauAlerte parCode(String code) =>
      values.firstWhere((n) => n.code == code, orElse: () => preoccupation);
}

enum DestinataireAlerte {
  centreSocial('centre_social'),
  police('police'),
  sante('sante');

  const DestinataireAlerte(this.code);
  final String code;

  static DestinataireAlerte parCode(String code) =>
      values.firstWhere((d) => d.code == code, orElse: () => centreSocial);
}

enum StatutAlerte {
  transmise('transmise'),
  priseEnCharge('prise_en_charge'),
  close('close');

  const StatutAlerte(this.code);
  final String code;

  static StatutAlerte parCode(String code) =>
      values.firstWhere((s) => s.code == code, orElse: () => transmise);
}

class AlerteSync {
  const AlerteSync({
    required this.id,
    required this.leve,
    required this.niveau,
    required this.commune,
    required this.transmiseA,
    required this.statut,
    this.delaiPriseEnChargeHeures,
  });

  final String id;
  final DateTime leve;
  final NiveauAlerte niveau;
  final String commune;
  final DestinataireAlerte transmiseA;
  final StatutAlerte statut;
  final int? delaiPriseEnChargeHeures;

  Map<String, Object?> versJson() => {
    'id': id,
    'leve': _iso(leve),
    'niveau': niveau.code,
    'commune': commune,
    'transmiseA': transmiseA.code,
    'statut': statut.code,
    'delaiPriseEnChargeHeures': delaiPriseEnChargeHeures,
  };
}

class PaquetSync {
  const PaquetSync({
    required this.appareilId,
    required this.relaisId,
    required this.commune,
    required this.envoyeLe,
    this.departement = 'Menoua',
    this.region = 'Ouest',
    this.groupes = const [],
    this.participants = const [],
    this.seances = const [],
    this.certificats = const [],
    this.alertes = const [],
  });

  final String appareilId;
  final String relaisId;
  final String commune;
  final String departement;
  final String region;
  final DateTime envoyeLe;
  final List<GroupeSync> groupes;
  final List<ParticipantSync> participants;
  final List<SeanceSync> seances;
  final List<CertificatSync> certificats;
  final List<AlerteSync> alertes;

  bool get estVide => seances.isEmpty && alertes.isEmpty;

  Map<String, Object?> versJson() => {
    'version': versionContratSync,
    'appareilId': appareilId,
    'relaisId': relaisId,
    'commune': commune,
    'departement': departement,
    'region': region,
    'envoyeLe': _iso(envoyeLe),
    'groupes': [for (final g in groupes) g.versJson()],
    'participants': [for (final p in participants) p.versJson()],
    'seances': [for (final s in seances) s.versJson()],
    'certificats': [for (final c in certificats) c.versJson()],
    'alertes': [for (final a in alertes) a.versJson()],
  };

  String versTexte({bool lisible = false}) => lisible
      ? const JsonEncoder.withIndent('  ').convert(versJson())
      : jsonEncode(versJson());
}

/// Platform answer to `POST /api/sync`.
class ReponseSync {
  const ReponseSync({
    required this.recu,
    required this.doublons,
    this.serveurLe,
  });

  final int recu;
  final int doublons;
  final DateTime? serveurLe;

  factory ReponseSync.depuisJson(Map<String, dynamic> json) => ReponseSync(
    recu: (json['recu'] as num?)?.toInt() ?? 0,
    doublons: (json['doublons'] as num?)?.toInt() ?? 0,
    serveurLe: json['serveurLe'] is String
        ? DateTime.tryParse(json['serveurLe'] as String)
        : null,
  );
}

/// QR fallback when there is no network at all: the packet is gzipped, encoded
/// in base64url and split into numbered chunks, one QR code each. A supervisor
/// scans them in any order; `TKM1|<i>/<n>|<chunk>` lets the platform rebuild it.
abstract final class CodageQr {
  static const String prefixe = 'TKM1';

  /// Comfortable for a QR code at medium error correction on a cheap camera.
  static const int tailleMorceau = 900;

  static List<String> decouper(String texte, {int taille = tailleMorceau}) {
    final compresse = base64Url.encode(gzip.encode(utf8.encode(texte)));
    final morceaux = <String>[];
    for (var debut = 0; debut < compresse.length; debut += taille) {
      morceaux.add(
        compresse.substring(debut, min(debut + taille, compresse.length)),
      );
    }
    final total = morceaux.length;
    return [
      for (var i = 0; i < total; i++) '$prefixe|${i + 1}/$total|${morceaux[i]}',
    ];
  }

  /// Inverse of [decouper]. Chunks can arrive in any order; a missing or
  /// foreign chunk is an error, never a silently truncated packet.
  static String recomposer(Iterable<String> codes) {
    final parIndex = <int, String>{};
    int? total;
    for (final code in codes) {
      final parties = code.split('|');
      if (parties.length != 3 || parties[0] != prefixe) {
        throw const FormatException('Code QR etranger a TOKAM.');
      }
      final position = parties[1].split('/');
      final index = int.parse(position[0]);
      final n = int.parse(position[1]);
      if (total != null && total != n) {
        throw const FormatException('Codes QR de paquets differents.');
      }
      total = n;
      parIndex[index] = parties[2];
    }
    if (total == null || parIndex.length != total) {
      throw const FormatException('Il manque des codes QR.');
    }
    final assemble = [for (var i = 1; i <= total; i++) parIndex[i]!].join();
    return utf8.decode(gzip.decode(base64Url.decode(assemble)));
  }
}

/// Random UUID v4, generated on the device. No package needed.
String nouvelUuid([Random? aleatoire]) {
  final rng = aleatoire ?? Random.secure();
  final octets = List<int>.generate(16, (_) => rng.nextInt(256));
  octets[6] = (octets[6] & 0x0f) | 0x40;
  octets[8] = (octets[8] & 0x3f) | 0x80;
  final hex = octets.map((o) => o.toRadixString(16).padLeft(2, '0')).join();
  return '${hex.substring(0, 8)}-${hex.substring(8, 12)}-'
      '${hex.substring(12, 16)}-${hex.substring(16, 20)}-${hex.substring(20)}';
}

String _iso(DateTime date) => date.toUtc().toIso8601String();

double _borne(double valeur) => valeur.clamp(0.0, 1.0).toDouble();
