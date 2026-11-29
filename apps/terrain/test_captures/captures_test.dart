// Screenshots of every key screen, rendered by Flutter itself at phone size
// (360 x 800 dp, density 3 = 1080 x 2400 px) with the real fonts.
//
//   flutter test test_captures --update-goldens
//
// Kept out of test/: these are deliverables, not assertions. The script
// scripts/captures-terrain.sh copies them to livrables/captures/v2/.
import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:terrain/app/etat_app.dart';
import 'package:terrain/data/base_locale.dart';
import 'package:terrain/main.dart';
import 'package:terrain/ui/acces/portail.dart';
import 'package:terrain/ui/coquille.dart';
import 'package:terrain/ui/demarrage.dart';

import '../test/outils_app.dart';

/// Startup that never finishes: the splash screen stays on screen, and no
/// database work starts in the fake-async zone.
class _EtatFige extends EtatApp {
  _EtatFige() : super(base: BaseLocale.enMemoire(), envoiAutomatique: false);

  @override
  Future<void> demarrer() => Completer<void>().future;
}

Future<void> retour(WidgetTester tester) async {
  tester.state<NavigatorState>(find.byType(Navigator).first).pop();
  await laisserFiler(tester);
}

Future<void> capturer(WidgetTester tester, String nom) async {
  await tester.pump(const Duration(milliseconds: 900));
  await expectLater(find.byType(AppTokam), matchesGoldenFile('v2/$nom.png'));
}

void main() {
  Future<void> telephone(WidgetTester tester) async {
    tester.view.physicalSize = const Size(1080, 2400);
    tester.view.devicePixelRatio = 3;
    addTearDown(tester.view.reset);
  }

  testWidgets('demarrage', (tester) async {
    await telephone(tester);
    await tester.runAsync(chargerPolices);
    final etat = _EtatFige()..langueInterface = const Locale('fr');
    await tester.pumpWidget(
      AppTokam(
        etat: etat,
        accueil: Demarrage(etat: etat, ensuite: (_) => const SizedBox()),
      ),
    );
    await tester.pump(const Duration(milliseconds: 950));
    await expectLater(
      find.byType(AppTokam),
      matchesGoldenFile('v2/01-demarrage.png'),
    );
    // Let the startup timer fire on an empty tree, then stop.
    await tester.pumpWidget(const SizedBox());
    await tester.pump(const Duration(seconds: 2));
  });

  testWidgets('premier lancement et nouveau groupe', (tester) async {
    await telephone(tester);
    await demarrerApp(tester);
    await capturer(tester, '02-premier-lancement');
    await toucher(tester, 'Créer un groupe');
    await tester.enterText(find.byType(TextField), 'Foto — groupe 2');
    await tester.pump();
    await capturer(tester, '03-nouveau-groupe');
  });

  testWidgets('parcours de demonstration', (tester) async {
    await telephone(tester);
    final transport = TransportDeTest()..horsLigne = true;
    await demarrerApp(tester, demonstration: true, transport: transport);
    await capturer(tester, '04-accueil');

    // Espace cours.
    await toucher(tester, 'Cours');
    await capturer(tester, '05-espace-cours');
    await toucher(tester, 'Discipline positive');
    await capturer(tester, '06-module-objectifs');
    await voir(tester, find.text('Déroulé minute par minute'));
    await tester.drag(find.byType(Scrollable).first, const Offset(0, -150));
    await capturer(tester, '07-module-deroule');
    await voir(tester, find.text('Voix des parents'));
    await tester.drag(find.byType(Scrollable).first, const Offset(0, -200));
    await capturer(tester, '08-module-voix-des-parents');
    await toucher(tester, 'Préparer ma séance');
    await capturer(tester, '09-preparer-ma-seance');
    await retour(tester);
    await retour(tester);

    // Seance du module 8 : presences, inscription, deroule, fin.
    await toucher(tester, 'Accueil');
    await toucher(tester, 'Commencer la séance');
    for (final n in [1, 2, 3, 5, 6, 8, 9, 10, 11, 12, 14]) {
      await toucher(tester, 'Parent $n');
    }
    await capturer(tester, '10-liste-de-presence');
    await toucher(tester, 'Inscrire un parent');
    await capturer(tester, '11-inscription-parent');
    await tester.tapAt(const Offset(180, 40));
    await laisserFiler(tester);
    await toucher(tester, 'Démarrer la séance');
    await toucher(tester, 'Séquence suivante');
    await tester.pump(const Duration(seconds: 3));
    await tester.drag(find.byType(Scrollable).first, const Offset(0, 3000));
    await tester.pump();
    await capturer(tester, '12-sequence-en-cours');
    var garde = 0;
    while (find.text('Terminer la séance').evaluate().isEmpty && garde < 20) {
      await toucher(tester, 'Séquence suivante');
      garde++;
    }
    await toucher(tester, 'Terminer la séance');
    await capturer(tester, '13-fin-de-seance');
    await voir(tester, find.byType(TextField));
    await tester.enterText(
      find.byType(TextField),
      'TALLA Jelf, relais Dschang',
    );
    await tester.pump();
    await toucher(tester, 'Signer et clôturer');
    await capturer(tester, '14-seance-signee-certificats');
    await toucher(tester, 'Retour à l\'accueil');

    // Tableau de bord du relais.
    await toucher(tester, 'Suivi');
    await capturer(tester, '15-tableau-de-bord');
    await voir(tester, find.text('Assiduité par séance'));
    await tester.drag(find.byType(Scrollable).first, const Offset(0, -250));
    await capturer(tester, '16-progression-assiduite');
    await voir(tester, find.text('Parent 3'));
    await capturer(tester, '17-parents-du-groupe');
    await toucher(tester, 'Parent 3');
    await capturer(tester, '18-suivi-parent');
    await retour(tester);

    // File de synchronisation et replis sans reseau.
    await toucher(tester, 'Envoi');
    await capturer(tester, '19-envoi-file-attente');
    await toucher(tester, 'Montrer le QR code');
    await capturer(tester, '20-envoi-qr-code');
    await retour(tester);

    // Alerte et reglages.
    await toucher(tester, 'Accueil');
    await toucher(tester, 'Signaler une situation grave');
    await capturer(tester, '21-signaler-une-situation');
    await retour(tester);
    await tester.tap(find.byTooltip('Réglages'));
    await laisserFiler(tester);
    await capturer(tester, '22-reglages-langue');
  });

  testWidgets('accueil en pidgin', (tester) async {
    await telephone(tester);
    await demarrerApp(tester, demonstration: true, locale: const Locale('pcm'));
    await capturer(tester, '23-accueil-pidgin');
  });

  testWidgets('accueil en anglais', (tester) async {
    await telephone(tester);
    await demarrerApp(
      tester,
      demonstration: true,
      locale: const Locale('en'),
      accueil: const Coquille(ongletInitial: Coquille.suivi),
    );
    await capturer(tester, '24-tableau-de-bord-anglais');
  });

  testWidgets('connexion, code d activation et code secret', (tester) async {
    await telephone(tester);
    Future<void> v3(String nom) async {
      await tester.pump(const Duration(milliseconds: 900));
      await expectLater(
        find.byType(AppTokam),
        matchesGoldenFile('v3/$nom.png'),
      );
    }

    final transport = TransportDeTest()
      ..reponseConnexion = (
        statut: 401,
        corps: '{"erreur":"identifiants"}',
      );
    final etat = await demarrerApp(
      tester,
      transport: transport,
      connecte: false,
      accueil: const Portail(),
    );
    await v3('01-connexion');
    await tester.enterText(
      find.byKey(const Key('identifiant')),
      'relais.foto@demo.tokam.app',
    );
    await tester.enterText(find.byKey(const Key('motDePasse')), 'secret');
    await toucher(tester, 'Se connecter');
    await v3('02-connexion-erreur');

    await toucher(tester, 'Découvrir en démonstration');
    await v3('03-code-activation-demonstration');
    await retour(tester);

    transport.reponseConnexion = (
      statut: 200,
      corps:
          '{"cle":"tkd_${'k' * 43}","profil":{"nom":"Relais de Foto (démo)","email":"relais.foto@demo.tokam.app","commune":"Dschang","region":"Ouest","departement":"Menoua","relaisId":"rlB0d2c3e4f5a6b7","espace":"menoua","espaceNom":"Menoua","demonstration":true}}',
    );
    await toucher(tester, 'Se connecter');
    await laisserFiler(tester, tours: 12);
    for (final c in ['4', '8', '2']) {
      await tester.tap(find.text(c));
      await tester.pump();
    }
    await v3('04-choisir-code-secret');
    await tester.tap(find.text('6'));
    await tester.pump();
    await tester.tap(find.byIcon(Icons.check_rounded));
    await laisserFiler(tester);
    for (final c in ['4', '8', '2', '6']) {
      await tester.tap(find.text(c));
      await tester.pump();
    }
    await tester.tap(find.byIcon(Icons.check_rounded));
    await laisserFiler(tester, tours: 10);
    await v3('05-accueil-connecte');

    await tester.runAsync(etat.verrouiller);
    await laisserFiler(tester);
    await tester.tap(find.text('1').last);
    await tester.pump();
    await v3('06-verrouille');

    await tester.runAsync(() => etat.deverrouiller('4826'));
    await laisserFiler(tester);
    await tester.tap(find.byTooltip('Réglages'));
    await laisserFiler(tester);
    await v3('07-reglages-compte');
    await tester.pumpWidget(const SizedBox());
  });
}
