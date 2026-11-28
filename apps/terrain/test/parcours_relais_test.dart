import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:terrain/ui/theme_tokam.dart';

import 'outils_app.dart';

/// The relay's whole journey, through the real screens, on an in-memory base:
/// create a group, register a parent, run a session minute by minute, sign it,
/// watch it wait in the queue, send it, read the dashboard.
void main() {
  /// Phone-sized surface: 360 x 800 dp, the low-end Android target.
  Future<void> taillerTelephone(WidgetTester tester) async {
    tester.view.physicalSize = const Size(1080, 2400);
    tester.view.devicePixelRatio = 3;
    addTearDown(tester.view.reset);
  }

  testWidgets('du groupe vide a la seance envoyee', (tester) async {
    await taillerTelephone(tester);
    // Pas de reseau pendant la seance : tout doit marcher quand meme.
    final transport = TransportDeTest()..horsLigne = true;
    final etat = await demarrerApp(tester, transport: transport);

    // Premier lancement : aucun groupe.
    expect(find.text('Aucun groupe sur cet appareil'), findsOneWidget);
    await toucher(tester, 'Créer un groupe');

    await tester.enterText(find.byType(TextField), 'Foto — groupe 2');
    await tester.pump();
    await toucher(tester, 'Créer le groupe');
    expect(etat.groupe?.nom, 'Foto — groupe 2');
    expect(find.text('Foto — groupe 2'), findsOneWidget);
    expect(find.text('Commencer la séance'), findsOneWidget);

    // Seance du module 1 : presences et inscription a la porte.
    await toucher(tester, 'Commencer la séance');
    expect(find.text('Liste de présence'), findsOneWidget);
    await toucher(tester, 'Inscrire un parent');
    await tester.enterText(find.byType(TextField), '699001122');
    await tester.pump();
    await toucher(tester, 'Inscrire');
    expect(find.text('Parent 1'), findsOneWidget);
    expect(find.text('1 présents sur 1 inscrits'), findsOneWidget);

    // Deroule : on traverse toutes les sequences.
    await toucher(tester, 'Démarrer la séance');
    var garde = 0;
    while (find.text('Terminer la séance').evaluate().isEmpty && garde < 20) {
      await toucher(tester, 'Séquence suivante');
      garde++;
    }
    await toucher(tester, 'Terminer la séance');

    // Fin : fidelite mesuree, signature, cloture.
    expect(find.text('Ce qui a été fait'), findsOneWidget);
    expect(find.text('100 %'), findsOneWidget);
    await voir(tester, find.byType(TextField));
    await tester.enterText(
      find.byType(TextField),
      'NGUEMO Marie, relais communautaire',
    );
    await tester.pump();
    await toucher(tester, 'Signer et clôturer');
    expect(
      find.text('Séance signée et enregistrée sur l\'appareil.'),
      findsOneWidget,
    );
    await toucher(tester, 'Retour à l\'accueil');

    // La seance attend l'envoi, le module 1 est termine.
    expect(etat.enAttente, 1);
    await voir(tester, find.text('1 séance en attente d\'envoi'));
    expect(find.text('1 séance en attente d\'envoi'), findsOneWidget);
    expect(etat.indicateurs!.modulesTermines, 1);
    expect(etat.indicateurs!.prochainModule, 2);

    // Tableau de bord.
    await toucher(tester, 'Suivi');
    expect(find.text('Tableau de bord'), findsOneWidget);
    expect(find.text('Parents inscrits'), findsOneWidget);
    expect(find.text('100 %'), findsWidgets);

    // Envoi : le paquet part, la file se vide.
    // Le reseau revient : envoi.
    transport.horsLigne = false;
    await toucher(tester, 'Envoi');
    await toucher(tester, 'Envoyer maintenant');
    expect(transport.paquets, hasLength(1));
    final seance = (transport.paquets.single['seances'] as List).single as Map;
    expect(seance['moduleNumero'], 1);
    expect(seance['presents'], hasLength(1));
    expect(seance['fidelite'], 1.0);
    expect(etat.enAttente, 0);
    expect(find.textContaining('Envoyé : 1'), findsOneWidget);
  });

  testWidgets('demonstration : file visible, espace cours et tableau de bord', (
    tester,
  ) async {
    await taillerTelephone(tester);
    final etat = await demarrerApp(tester, demonstration: true);

    expect(find.text('Données de démonstration'), findsOneWidget);
    await voir(tester, find.text('3 séances en attente d\'envoi'));
    expect(find.text('3 séances en attente d\'envoi'), findsOneWidget);
    expect(etat.indicateurs!.prochainModule, 8);

    await toucher(tester, 'Cours');
    expect(find.text('Espace cours'), findsOneWidget);
    await toucher(tester, 'Discipline positive');
    expect(find.text('Objectifs'), findsOneWidget);
    await voir(tester, find.text('Déroulé minute par minute'));
    expect(find.text('Déroulé minute par minute'), findsOneWidget);
    await toucher(tester, 'Préparer ma séance');
    expect(find.text('À relire avant la séance'), findsOneWidget);
  });

  testWidgets('aucun texte sous 18 px ni cible sous 64 px a l accueil', (
    tester,
  ) async {
    await taillerTelephone(tester);
    await demarrerApp(tester, demonstration: true);
    for (final texte in tester.widgetList<Text>(find.byType(Text))) {
      final element = find.byWidget(texte);
      if (element.evaluate().isEmpty) continue;
      final style = DefaultTextStyle.of(
        tester.element(element),
      ).style.merge(texte.style);
      final taille = style.fontSize;
      if (taille == null) continue;
      expect(
        taille,
        greaterThanOrEqualTo(Tokam.texteSm),
        reason: 'Texte trop petit : "${texte.data}"',
      );
    }
    for (final bouton in [
      ...tester.widgetList(find.byType(FilledButton)),
      ...tester.widgetList(find.byType(OutlinedButton)),
    ]) {
      expect(
        tester.getSize(find.byWidget(bouton)).height,
        greaterThanOrEqualTo(Tokam.cibleTactile),
      );
    }
  });

  testWidgets('l interface passe en pidgin et en anglais', (tester) async {
    await taillerTelephone(tester);
    await demarrerApp(tester, demonstration: true, locale: const Locale('pcm'));
    expect(find.text('Start di sesion'), findsOneWidget);
    await voir(tester, find.text('3 sesion di wet fo sen'));
    expect(find.text('3 sesion di wet fo sen'), findsOneWidget);
  });

  testWidgets('en anglais', (tester) async {
    await taillerTelephone(tester);
    await demarrerApp(tester, demonstration: true, locale: const Locale('en'));
    expect(find.text('Start the session'), findsOneWidget);
    expect(find.text('Demonstration data'), findsOneWidget);
  });

  testWidgets('le yemba retombe sur le francais sans planter', (tester) async {
    await taillerTelephone(tester);
    await demarrerApp(tester, demonstration: true, locale: const Locale('ybb'));
    expect(find.text('Commencer la séance'), findsOneWidget);
  });
}
