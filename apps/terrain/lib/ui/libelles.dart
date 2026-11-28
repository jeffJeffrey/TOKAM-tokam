import 'package:flutter/material.dart';

import '../domain/indicateurs.dart';
import '../domain/langue.dart';
import '../domain/module.dart';
import '../l10n/app_localizations.dart';

/// Labels of domain values, all through the i18n keys: no user-facing string is
/// hard-coded in a widget.
extension LibellesTokam on AppLocalizations {
  String langue(Langue langue) => switch (langue) {
    Langue.fr => langueFr,
    Langue.en => langueEn,
    Langue.pcm => languePcm,
    Langue.ybb => langueYbb,
  };

  String langueCode(String code) {
    final l = Langue.parCode(code);
    return l == null ? code : langue(l);
  }

  String typeSequence(TypeSequence type) => switch (type) {
    TypeSequence.accueil => typeAccueil,
    TypeSequence.evaluationDevoir => typeEvaluationDevoir,
    TypeSequence.objectifs => typeObjectifs,
    TypeSequence.expose => typeExpose,
    TypeSequence.brainstorming => typeBrainstorming,
    TypeSequence.conte => typeConte,
    TypeSequence.jeuDeRole => typeJeuDeRole,
    TypeSequence.travauxGroupe => typeTravauxGroupe,
    TypeSequence.briseGlace => typeBriseGlace,
    TypeSequence.evaluationSession => typeEvaluationSession,
    TypeSequence.devoir => typeDevoir,
    TypeSequence.cloture => typeCloture,
  };

  String responsable(Responsable r) => switch (r) {
    Responsable.animateur => respAnimateur,
    Responsable.participants => respParticipants,
    Responsable.lesDeux => respLesDeux,
  };

  String etat(EtatModule etat) => switch (etat) {
    EtatModule.nonCommence => etatNonCommence,
    EtatModule.enCours => etatEnCours,
    EtatModule.termine => etatTermine,
  };

  String role(String code) => switch (code) {
    'mere' => roleMere,
    'pere' => rolePere,
    'grand_parent' => roleGrandParent,
    'tuteur' => roleTuteur,
    _ => roleAutre,
  };

  /// `Module 8`, `Module 4b`, and the closing module by its own word.
  String module(String code) => moduleCode(code);
}

/// Icon of each sequence type: every label is doubled by a picture.
IconData iconeSequence(TypeSequence type) => switch (type) {
  TypeSequence.accueil => Icons.waving_hand_rounded,
  TypeSequence.evaluationDevoir => Icons.assignment_turned_in_rounded,
  TypeSequence.objectifs => Icons.flag_rounded,
  TypeSequence.expose => Icons.record_voice_over_rounded,
  TypeSequence.brainstorming => Icons.lightbulb_rounded,
  TypeSequence.conte => Icons.auto_stories_rounded,
  TypeSequence.jeuDeRole => Icons.theater_comedy_rounded,
  TypeSequence.travauxGroupe => Icons.groups_rounded,
  TypeSequence.briseGlace => Icons.music_note_rounded,
  TypeSequence.evaluationSession => Icons.fact_check_rounded,
  TypeSequence.devoir => Icons.home_work_rounded,
  TypeSequence.cloture => Icons.celebration_rounded,
};

IconData iconeEtat(EtatModule etat) => switch (etat) {
  EtatModule.nonCommence => Icons.radio_button_unchecked_rounded,
  EtatModule.enCours => Icons.timelapse_rounded,
  EtatModule.termine => Icons.check_circle_rounded,
};

/// Calendar date without locale data: `pcm` and `ybb` have no CLDR tables, so
/// dates are written `28/11/2026` everywhere rather than risking a crash.
String dateCourte(DateTime date) {
  final local = date.toLocal();
  String deux(int n) => n.toString().padLeft(2, '0');
  return '${deux(local.day)}/${deux(local.month)}/${local.year}';
}

String pourcent(double valeur) => '${(valeur * 100).round()}';
