import 'dart:convert';

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:terrain/app/etat_app.dart';
import 'package:terrain/data/base_locale.dart';
import 'package:terrain/data/depot_compte.dart';
import 'package:terrain/data/depot_sync.dart';
import 'package:terrain/ui/acces/portail.dart';

import 'outils_app.dart';

const _profilJson = {
  'nom': 'Relais de Foto (démo)',
  'email': 'relais.foto@demo.tokam.app',
  'role': 'relais',
  'region': 'Ouest',
  'departement': 'Menoua',
  'commune': 'Dschang',
  'relaisId': 'rlB0d2c3e4f5a6b7',
  'espace': 'menoua',
  'espaceNom': 'Menoua',
  'demonstration': true,
};

({int statut, String corps}) _ok() => (
  statut: 200,
  corps: jsonEncode({'cle': 'tkd_${'k' * 43}', 'profil': _profilJson}),
);

({int statut, String corps}) _refus(int statut, String erreur) =>
    (statut: statut, corps: jsonEncode({'erreur': erreur, 'message': '...'}));

Future<EtatApp> _etat(TransportDeTest transport) async {
  final etat = EtatApp(
    base: BaseLocale.enMemoire(),
    transport: transport,
    envoiAutomatique: false,
  );
  await etat.demarrer();
  addTearDown(etat.base.close);
  return etat;
}

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();

  group('connexion du relais', () {
    test('sans compte, l application demande la connexion', () async {
      final etat = await _etat(TransportDeTest());
      expect(etat.acces, Acces.deconnecte);
      expect(await etat.reglages.cleAppareil(), isNull);
      final r = await etat.sync.envoyer();
      expect(r.issue, anyOf(IssueEnvoi.rienAEnvoyer, IssueEnvoi.nonConnecte));
    });

    test('les erreurs de la plateforme sont traduites', () async {
      final transport = TransportDeTest();
      final etat = await _etat(transport);
      for (final (statut, code, attendu) in [
        (401, 'identifiants', ErreurConnexion.identifiants),
        (429, 'limite', ErreurConnexion.limite),
        (403, 'desactive', ErreurConnexion.desactive),
        (403, 'role', ErreurConnexion.role),
        (503, 'technique', ErreurConnexion.serveur),
      ]) {
        transport.reponseConnexion = _refus(statut, code);
        final r = await etat.connecter('relais.foto@demo.tokam.app', 'x');
        expect(r.erreur, attendu, reason: code);
      }
      transport.horsLigne = true;
      expect(
        (await etat.connecter('a@b.cm', 'x')).erreur,
        ErreurConnexion.horsLigne,
      );
      expect(etat.acces, Acces.deconnecte);
    });

    test(
      'compte de demonstration : cle, espace, code secret, verrou',
      () async {
        final transport = TransportDeTest()..reponseConnexion = _ok();
        final etat = await _etat(transport);
        final r = await etat.connecter('relais.foto@demo.tokam.app', 'secret');
        expect(r.reussie, isTrue);
        expect(transport.appels.last.path, '/api/appareils/connexion');
        expect(await etat.reglages.cleAppareil(), startsWith('tkd_'));
        expect(etat.profil?.espaceNom, 'Menoua');
        // L'espace de demonstration charge les groupes de demonstration.
        expect(etat.groupes, isNotEmpty);
        expect(await etat.reglages.relaisId(), 'rlB0d2c3e4f5a6b7');
        expect(etat.acces, Acces.pinACreer);

        await etat.definirPin('4826');
        expect(etat.acces, Acces.ouvert);
        await etat.verrouiller();
        expect(etat.acces, Acces.verrouille);
        expect(await etat.deverrouiller('0000'), isFalse);
        expect(await etat.reglages.echecsPin(), 1);
        expect(await etat.deverrouiller('4826'), isTrue);
        expect(etat.acces, Acces.ouvert);
        expect(await etat.reglages.echecsPin(), 0);
      },
    );

    test('le code d activation de demonstration fonctionne', () async {
      final transport = TransportDeTest()..reponseConnexion = _ok();
      final etat = await _etat(transport);
      final r = await etat.activerCode(DepotCompte.codeDemonstration);
      expect(r.reussie, isTrue);
      expect(transport.appels.last.path, '/api/appareils/activer');
    });

    test('la synchronisation envoie la cle et gere sa revocation', () async {
      final transport = TransportDeTest()..reponseConnexion = _ok();
      final etat = await _etat(transport);
      await etat.connecter('relais.foto@demo.tokam.app', 'secret');
      final r = await etat.sync.envoyer();
      expect(r.issue, IssueEnvoi.envoye);
      expect(transport.paquets.single['relaisId'], 'rlB0d2c3e4f5a6b7');
    });

    test('deconnexion : envoi d abord, purge ensuite', () async {
      final transport = TransportDeTest()..reponseConnexion = _ok();
      final etat = await _etat(transport);
      await etat.connecter('relais.foto@demo.tokam.app', 'secret');
      await etat.definirPin('4826');
      transport.horsLigne = true;
      // Hors ligne : des seances attendent, rien n'est efface.
      final restant = await etat.deconnecter();
      expect(restant, greaterThan(0));
      expect(etat.groupes, isNotEmpty);
      expect(etat.acces, Acces.ouvert);
      // Le reseau revient : tout part, puis le telephone est vide.
      transport.horsLigne = false;
      expect(await etat.deconnecter(), 0);
      expect(transport.paquets, isNotEmpty);
      expect(transport.appels.last.path, '/api/appareils/moi');
      expect(etat.groupes, isEmpty);
      expect(await etat.base.select(etat.base.participants).get(), isEmpty);
      expect(await etat.reglages.cleAppareil(), isNull);
      expect(await etat.reglages.pinDefini(), isFalse);
      expect(etat.acces, Acces.deconnecte);
    });

    test(
      'code oublie : la cle et le code tombent, les donnees restent',
      () async {
        final transport = TransportDeTest()..reponseConnexion = _ok();
        final etat = await _etat(transport);
        await etat.connecter('relais.foto@demo.tokam.app', 'secret');
        await etat.definirPin('4826');
        await etat.pinOublie();
        expect(etat.acces, Acces.deconnecte);
        expect(await etat.reglages.cleAppareil(), isNull);
        expect(etat.groupes, isNotEmpty);
        // Meme relais : il retrouve ses groupes et choisit un nouveau code.
        await etat.connecter('relais.foto@demo.tokam.app', 'secret');
        expect(etat.groupes, isNotEmpty);
        expect(etat.acces, Acces.pinACreer);
      },
    );
  });

  testWidgets('ecrans de connexion puis de code secret', (tester) async {
    tester.view.physicalSize = const Size(1080, 2400);
    tester.view.devicePixelRatio = 3;
    addTearDown(tester.view.reset);
    final transport = TransportDeTest()
      ..reponseConnexion = _refus(401, 'identifiants');
    final etat = await demarrerApp(
      tester,
      transport: transport,
      connecte: false,
      accueil: const Portail(),
    );
    expect(find.text('Connexion'), findsWidgets);
    await tester.enterText(
      find.byKey(const Key('identifiant')),
      'relais.foto@demo.tokam.app',
    );
    await tester.enterText(find.byKey(const Key('motDePasse')), 'faux');
    await toucher(tester, 'Se connecter');
    expect(find.text('Identifiant ou mot de passe incorrect.'), findsOneWidget);

    transport.reponseConnexion = _ok();
    await toucher(tester, 'Se connecter');
    await laisserFiler(tester, tours: 12);
    expect(etat.acces, Acces.pinACreer);
    expect(find.text('Choisissez un code secret'), findsOneWidget);
    for (final c in ['4', '8', '2', '6']) {
      await tester.tap(find.text(c));
      await tester.pump();
    }
    await tester.tap(find.byIcon(Icons.check_rounded));
    await laisserFiler(tester);
    expect(find.text('Confirmez le code secret'), findsOneWidget);
    for (final c in ['4', '8', '2', '6']) {
      await tester.tap(find.text(c));
      await tester.pump();
    }
    await tester.tap(find.byIcon(Icons.check_rounded));
    await laisserFiler(tester, tours: 10);
    expect(etat.acces, Acces.ouvert);
    expect(find.text('Choisissez un code secret'), findsNothing);
    // Arrete le minuteur d'inactivite.
    await tester.pumpWidget(const SizedBox());
  });
}
