import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:terrain/app/localisation.dart';
import 'package:terrain/domain/langue.dart';
import 'package:terrain/data/lecteur_audio.dart';
import 'package:terrain/domain/module.dart';
import 'package:terrain/ui/composants.dart';
import 'package:terrain/ui/session/ecran_sequence.dart';
import 'package:terrain/ui/session/vue_modele_session.dart';
import 'package:terrain/ui/theme_tokam.dart';
import 'package:terrain/l10n/app_localizations.dart';

Module _moduleAvecTexte() => Module(
  numero: 8,
  titre: 'Discipline positive',
  objectifs: const ['objectif'],
  dureeTotaleMinutes: 15,
  slogan: 'slogan',
  devoirMaison: 'devoir',
  messagesCles: const [],
  sequences: [
    const Sequence(
      ordre: 1,
      titre: 'Accueil et installation',
      type: TypeSequence.accueil,
      dureeMinutes: 5,
      scriptAnimation: 'Souhaitez la bienvenue aux parents.',
      responsable: Responsable.animateur,
      segmentsAudio: ['m08-s01-accueil-fr', 'm08-s01-accueil-ybb'],
    ),
    const Sequence(
      ordre: 2,
      titre: 'TODO_CONTENU_MINPROFF — titre',
      type: TypeSequence.conte,
      dureeMinutes: null,
      scriptAnimation: 'TODO_CONTENU_MINPROFF — relever le conte du module 8.',
      responsable: Responsable.lesDeux,
      segmentsAudio: ['m08-s02-conte-fr'],
    ),
  ],
);

/// Stands in for the real player: widget tests have no audio platform channel,
/// and the point here is the screen's behaviour, not just_audio's.
class _LecteurSansCorpus extends LecteurAudio {
  @override
  Future<bool> jouerSegment(String identifiantSegment) async => false;
}

Future<VueModeleSession> _poser(
  WidgetTester tester, {
  Langue langue = Langue.fr,
  LecteurAudio? lecteur,
}) async {
  final vm = VueModeleSession(module: _moduleAvecTexte());
  await tester.pumpWidget(
    MaterialApp(
      theme: themeTokam(),
      locale: const Locale('fr'),
      supportedLocales: AppLocalizations.supportedLocales,
      localizationsDelegates: delegatesTokam,
      home: EcranSequence(vueModele: vm, langue: langue, lecteur: lecteur),
    ),
  );
  return vm;
}

void main() {
  testWidgets('affiche le script d animation et la position dans la session', (
    tester,
  ) async {
    await _poser(tester);
    expect(find.text('Souhaitez la bienvenue aux parents.'), findsOneWidget);
    expect(find.text('Accueil et installation'), findsOneWidget);
    expect(find.text('Séquence 1 sur 2'), findsOneWidget);
  });

  testWidgets('affiche le temps restant et le decompte', (tester) async {
    final vm = await _poser(tester);
    expect(find.text('05:00'), findsOneWidget);
    vm.avancerDe(const Duration(minutes: 1, seconds: 30));
    await tester.pump();
    expect(find.text('03:30'), findsOneWidget);
  });

  testWidgets('avertit au lieu de faire lire un texte non officiel', (
    tester,
  ) async {
    final vm = await _poser(tester);
    vm.suivante();
    await tester.pump();

    expect(find.byType(BandeauContenuManquant), findsOneWidget);
    expect(find.text('Texte officiel manquant — ne pas lire'), findsOneWidget);
    // Le marqueur technique n'est jamais montre tel quel au relais.
    expect(find.textContaining('TODO_CONTENU_MINPROFF'), findsNothing);
  });

  testWidgets('bascule en chronometre quand la duree officielle manque', (
    tester,
  ) async {
    final vm = await _poser(tester);
    vm.suivante();
    await tester.pump();
    expect(
      find.text('Temps écoulé (durée à relever dans le guide)'),
      findsOneWidget,
    );
  });

  testWidgets('propose l ecoute quand le segment existe dans la langue', (
    tester,
  ) async {
    await _poser(tester, langue: Langue.ybb);
    expect(find.text('Écouter en Yemba'), findsOneWidget);
  });

  testWidgets('n offre pas d ecoute sans segment dans la langue du groupe', (
    tester,
  ) async {
    final vm = await _poser(tester, langue: Langue.ybb);
    vm.suivante(); // sequence 2 : segment fr seulement
    await tester.pump();
    expect(find.textContaining('Écouter'), findsNothing);
  });

  testWidgets('ne laisse pas le message audio d une sequence sur la suivante', (
    tester,
  ) async {
    // Regression : vu sur appareil le 13 aout 2026. Le message « enregistrement
    // pas encore disponible » restait affiche apres un changement de sequence
    // et disait donc quelque chose de faux sur la sequence en cours.
    final vm = await _poser(tester, lecteur: _LecteurSansCorpus());
    await tester.tap(find.text('Écouter en Français'));
    await tester.pumpAndSettle();
    expect(find.textContaining('pas encore disponible'), findsOneWidget);

    vm.suivante();
    await tester.pump();
    expect(find.textContaining('pas encore disponible'), findsNothing);
  });

  testWidgets('avance a la sequence suivante', (tester) async {
    final vm = await _poser(tester);
    await tester.tap(find.text('Séquence suivante'));
    await tester.pump();
    expect(vm.ordreCourant, 2);
    expect(find.text('Terminer la séance'), findsOneWidget);
  });

  testWidgets('desactive « Precedente » sur la premiere sequence', (
    tester,
  ) async {
    await _poser(tester);
    final bouton = tester.widget<OutlinedButton>(
      find.ancestor(
        of: find.text('Précédente'),
        matching: find.byType(OutlinedButton),
      ),
    );
    expect(bouton.onPressed, isNull);
  });

  testWidgets('respecte le plancher de 64 px sur les cibles tactiles', (
    tester,
  ) async {
    await _poser(tester);
    for (final type in [
      find.byType(FilledButton),
      find.byType(OutlinedButton),
    ]) {
      for (final element in tester.widgetList(type)) {
        final taille = tester.getSize(find.byWidget(element));
        expect(
          taille.height,
          greaterThanOrEqualTo(Tokam.cibleTactile),
          reason: 'Cible tactile trop petite : ${element.runtimeType}',
        );
      }
    }
  });

  testWidgets('ne descend jamais sous 18 px de texte', (tester) async {
    await _poser(tester);
    for (final widget in tester.widgetList<Text>(find.byType(Text))) {
      final taille =
          widget.style?.fontSize ??
          Theme.of(
            tester.element(find.byType(EcranSequence)),
          ).textTheme.bodyMedium?.fontSize;
      if (taille != null) {
        expect(
          taille,
          greaterThanOrEqualTo(Tokam.texteSm),
          reason: 'Texte trop petit : "${widget.data}"',
        );
      }
    }
  });
}
