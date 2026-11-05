import 'langue.dart';
import 'marqueurs.dart';

/// Sequence types of the invariant session anatomy of the MINPROFF guide.
/// Mirrors `packages/core/src/module.ts`.
enum TypeSequence {
  accueil('accueil', 'Accueil'),
  evaluationDevoir('evaluation_devoir', 'Evaluation du devoir'),
  objectifs('objectifs', 'Objectifs'),

  /// Facilitator-led explanation with questions and answers. Module 8 opens
  /// with one, so the invariant skeleton of docs/01 is not the whole story.
  expose('expose', 'Expose'),
  brainstorming('brainstorming', 'Brainstorming'),
  conte('conte', 'Conte'),
  jeuDeRole('jeu_de_role', 'Jeu de role'),
  travauxGroupe('travaux_groupe', 'Travaux de groupe'),
  briseGlace('brise_glace', 'Brise-glace'),
  evaluationSession('evaluation_session', 'Evaluation de la session'),
  devoir('devoir', 'Devoir a la maison'),
  cloture('cloture', 'Cloture');

  const TypeSequence(this.code, this.libelle);

  final String code;
  final String libelle;

  static TypeSequence parCode(String code) {
    for (final type in TypeSequence.values) {
      if (type.code == code) return type;
    }
    throw FormatException('Type de sequence inconnu : $code');
  }
}

enum Responsable {
  animateur('animateur', 'Le facilitateur'),
  participants('participants', 'Les parents'),
  lesDeux('les_deux', 'Le facilitateur et les parents');

  const Responsable(this.code, this.libelle);

  final String code;
  final String libelle;

  static Responsable parCode(String code) {
    for (final responsable in Responsable.values) {
      if (responsable.code == code) return responsable;
    }
    throw FormatException('Responsable inconnu : $code');
  }
}

class SupportImage {
  const SupportImage({required this.chemin, required this.description});

  /// Path inside the module asset pack. Never a network URL.
  final String chemin;
  final String description;

  factory SupportImage.depuisJson(Map<String, dynamic> json) => SupportImage(
    chemin: json['chemin'] as String,
    description: json['description'] as String,
  );
}

class Sequence {
  const Sequence({
    required this.ordre,
    required this.titre,
    required this.type,
    required this.dureeMinutes,
    required this.scriptAnimation,
    required this.responsable,
    required this.segmentsAudio,
    this.image,
    this.notes,
  });

  final int ordre;
  final String titre;
  final TypeSequence type;

  /// `null` when the official timing has not been transcribed yet — never a guess.
  final int? dureeMinutes;
  final String scriptAnimation;
  final Responsable responsable;
  final List<String> segmentsAudio;
  final SupportImage? image;
  final String? notes;

  /// True while the official wording is still missing from the guide.
  bool get attendLeTexteOfficiel =>
      estATranscrire(scriptAnimation) || estATranscrire(titre);

  /// Audio segment recorded in [langue], when it exists in the corpus index.
  String? segmentPourLangue(Langue langue) {
    for (final id in segmentsAudio) {
      if (id.endsWith('-${langue.code}')) return id;
    }
    return null;
  }

  factory Sequence.depuisJson(Map<String, dynamic> json) => Sequence(
    ordre: json['ordre'] as int,
    titre: json['titre'] as String,
    type: TypeSequence.parCode(json['type'] as String),
    dureeMinutes: json['dureeMinutes'] as int?,
    scriptAnimation: json['scriptAnimation'] as String,
    responsable: Responsable.parCode(json['responsable'] as String),
    segmentsAudio: ((json['segmentsAudio'] as List<dynamic>?) ?? const [])
        .cast<String>(),
    image: json['image'] == null
        ? null
        : SupportImage.depuisJson(json['image'] as Map<String, dynamic>),
    notes: json['notes'] as String?,
  );
}

class Module {
  const Module({
    required this.numero,
    required this.titre,
    required this.objectifs,
    required this.dureeTotaleMinutes,
    required this.slogan,
    required this.devoirMaison,
    required this.messagesCles,
    required this.sequences,
  });

  final num numero;
  final String titre;
  final List<String> objectifs;
  final int dureeTotaleMinutes;

  /// `null` when the module carries no slogan — module 8 does not.
  final String? slogan;
  final String devoirMaison;
  final List<String> messagesCles;
  final List<Sequence> sequences;

  factory Module.depuisJson(Map<String, dynamic> json) {
    final sequences =
        (json['sequences'] as List<dynamic>)
            .map((brut) => Sequence.depuisJson(brut as Map<String, dynamic>))
            .toList()
          ..sort((a, b) => a.ordre.compareTo(b.ordre));

    for (var index = 0; index < sequences.length; index++) {
      if (sequences[index].ordre != index + 1) {
        throw FormatException(
          'Les ordres de sequence doivent etre contigus a partir de 1 '
          '(recu ${sequences.map((s) => s.ordre).join(', ')}).',
        );
      }
    }

    return Module(
      numero: json['numero'] as num,
      titre: json['titre'] as String,
      objectifs: (json['objectifs'] as List<dynamic>).cast<String>(),
      dureeTotaleMinutes: json['dureeTotaleMinutes'] as int,
      slogan: json['slogan'] as String?,
      devoirMaison: json['devoirMaison'] as String,
      messagesCles: ((json['messagesCles'] as List<dynamic>?) ?? const [])
          .cast<String>(),
      sequences: sequences,
    );
  }
}
