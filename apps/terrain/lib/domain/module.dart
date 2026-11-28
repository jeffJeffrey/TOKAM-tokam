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

/// End-of-session evaluation question as printed in the guide.
class QuestionEvaluation {
  const QuestionEvaluation({
    required this.question,
    this.reponsesAttendues = const [],
  });

  final String question;

  /// Filled only when the guide itself gives the expected answers.
  final List<String> reponsesAttendues;

  factory QuestionEvaluation.depuisJson(Object? brut) {
    if (brut is String) return QuestionEvaluation(question: brut);
    final json = brut as Map<String, dynamic>;
    return QuestionEvaluation(
      question: json['question'] as String,
      reponsesAttendues:
          ((json['reponsesAttendues'] as List<dynamic>?) ?? const [])
              .cast<String>(),
    );
  }
}

/// A parent question answered in the guide's own words (voice line scripts).
class FicheParent {
  const FicheParent({
    required this.id,
    required this.question,
    required this.reponse,
    required this.sequenceOrdre,
    this.sourcePages = const [],
  });

  final String id;
  final String question;
  final String reponse;
  final int sequenceOrdre;
  final List<int> sourcePages;

  factory FicheParent.depuisJson(Map<String, dynamic> json) => FicheParent(
    id: json['id'] as String,
    question: json['question'] as String,
    reponse: json['reponse'] as String,
    sequenceOrdre: json['sequenceOrdre'] as int,
    sourcePages: ((json['sourcePages'] as List<dynamic>?) ?? const [])
        .cast<int>(),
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
    this.materiel = const [],
    this.questionsEvaluation = const [],
    this.fichesParent = const [],
    this.pageDebut,
    this.pageFin,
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

  /// Materials and visual tools listed by the guide for the session.
  final List<String> materiel;
  final List<QuestionEvaluation> questionsEvaluation;
  final List<FicheParent> fichesParent;

  /// Where the module sits in the guide PDF, when transcribed.
  final int? pageDebut;
  final int? pageFin;

  /// Short label of the module number: `8`, `4b` for part 2 of module 4,
  /// `Fin` for the closing module.
  String get code => codeModule(numero);

  /// Images of the picture box used by the sequences, in session order.
  List<SupportImage> get outilsVisuels => [
    for (final sequence in sequences)
      if (sequence.image != null) sequence.image!,
  ];

  /// Languages with at least one recorded segment declared for this module.
  Set<Langue> get languesAudio => {
    for (final sequence in sequences)
      for (final langue in Langue.values)
        if (sequence.segmentPourLangue(langue) != null) langue,
  };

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

    final pages = json['pages'] as Map<String, dynamic>?;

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
      materiel: ((json['materiel'] as List<dynamic>?) ?? const [])
          .cast<String>(),
      questionsEvaluation:
          ((json['questionsEvaluation'] as List<dynamic>?) ?? const [])
              .map(QuestionEvaluation.depuisJson)
              .toList(),
      fichesParent: ((json['fichesParent'] as List<dynamic>?) ?? const [])
          .map((brut) => FicheParent.depuisJson(brut as Map<String, dynamic>))
          .toList(),
      pageDebut: pages?['debut'] as int?,
      pageFin: pages?['fin'] as int?,
    );
  }
}

/// Number of the closing module in the sync contract (`moduleNumero` 11).
const int numeroModuleDeFin = 11;

/// `8` → `8`, `4.5` → `4b`, `11` → `Fin`.
String codeModule(num numero) {
  if (numero == numeroModuleDeFin) return 'Fin';
  final entier = numero.floor();
  return numero == entier ? '$entier' : '${entier}b';
}
