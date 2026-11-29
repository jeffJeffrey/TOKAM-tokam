import 'dart:convert';
import 'dart:io';

import 'package:flutter/services.dart';

import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:terrain/app/etat_app.dart';
import 'package:terrain/data/base_locale.dart';
import 'package:terrain/data/depot_sync.dart';
import 'package:terrain/data/reglages.dart';
import 'package:terrain/main.dart';
import 'package:terrain/ui/coquille.dart';

/// Stands in for the platform: records packets and acknowledges them.
class TransportDeTest implements TransportSync {
  final List<Map<String, dynamic>> paquets = [];
  bool horsLigne = false;

  /// Answer to sign-in calls (`/api/appareils/...`), as the platform would.
  ({int statut, String corps})? reponseConnexion;
  final List<Uri> appels = [];

  @override
  Future<({int statut, String corps})> supprimer(Uri url, {String? cle}) async {
    appels.add(url);
    if (horsLigne) throw StateError('hors ligne');
    return (statut: 200, corps: '{"revoque":true}');
  }

  @override
  Future<({int statut, String corps})> poster(
    Uri url,
    String json, {
    String? cle,
  }) async {
    appels.add(url);
    if (horsLigne) throw StateError('hors ligne');
    if (url.path.startsWith('/api/appareils/')) {
      return reponseConnexion ?? (statut: 503, corps: '{"erreur":"technique"}');
    }
    final paquet = jsonDecode(json) as Map<String, dynamic>;
    paquets.add(paquet);
    return (
      statut: 200,
      corps: jsonEncode({
        'recu': (paquet['seances'] as List).length,
        'doublons': 0,
      }),
    );
  }
}

const profilDeTest = ProfilRelais(
  nom: 'Relais de Foto',
  email: 'relais.foto@demo.tokam.app',
  commune: 'Dschang',
  region: 'Ouest',
  departement: 'Menoua',
  relaisId: 'rl_test_relais',
  espace: 'menoua',
  espaceNom: 'Menoua',
  demonstration: true,
);

bool _policesChargees = false;

/// Loads the real fonts (Noto Sans, Material Icons) instead of the test font,
/// so layout — and overflow at 360 dp — is the one a phone shows.
Future<void> chargerPolices() async {
  if (_policesChargees) return;
  _policesChargees = true;
  Future<ByteData> fichier(String chemin) async =>
      ByteData.sublistView(await File(chemin).readAsBytes());
  final racine =
      Platform.environment['FLUTTER_ROOT'] ??
      '${Platform.environment['HOME']}/develop/flutter';
  for (final (famille, fichiers) in [
    (
      'NotoSans',
      ['assets/fonts/NotoSans-Regular.ttf', 'assets/fonts/NotoSans-Bold.ttf'],
    ),
    ('NotoSansDisplay', ['assets/fonts/NotoSansDisplay-Bold.ttf']),
    (
      'MaterialIcons',
      ['$racine/bin/cache/artifacts/material_fonts/MaterialIcons-Regular.otf'],
    ),
  ]) {
    final chargeur = FontLoader(famille);
    for (final f in fichiers) {
      chargeur.addFont(fichier(f));
    }
    await chargeur.load();
  }
}

/// Lets the in-memory SQLite and asset futures complete between frames.
Future<void> laisserFiler(WidgetTester tester, {int tours = 6}) async {
  for (var i = 0; i < tours; i++) {
    await tester.runAsync(
      () => Future<void>.delayed(const Duration(milliseconds: 20)),
    );
    await tester.pump(const Duration(milliseconds: 100));
  }
}

/// Starts the full app on an in-memory base, past the startup screen.
Future<EtatApp> demarrerApp(
  WidgetTester tester, {
  bool demonstration = false,
  TransportSync? transport,
  Locale? locale,
  Widget? accueil,
  bool connecte = true,
}) async {
  final etat = EtatApp(
    base: BaseLocale.enMemoire(),
    transport: transport ?? TransportDeTest(),
    envoiAutomatique: false,
  );
  await tester.runAsync(() async {
    await chargerPolices();
    await etat.demarrer();
    if (connecte) {
      await etat.reglages.definirConnexion('tkd_cle_de_test', profilDeTest);
    }
    if (demonstration) await etat.installerDemonstration();
    await etat.changerLangue(locale ?? const Locale('fr'));
  });
  addTearDown(() async {
    await tester.runAsync(() => etat.base.close());
  });
  await tester.pumpWidget(
    AppTokam(etat: etat, accueil: accueil ?? const Coquille()),
  );
  await laisserFiler(tester);
  return etat;
}

/// Scrolls the main list until [cible] is built and on screen.
Future<void> voir(WidgetTester tester, Finder cible) async {
  if (cible.evaluate().isEmpty) {
    await tester.scrollUntilVisible(
      cible,
      250,
      scrollable: find.byType(Scrollable).first,
    );
  }
  await tester.ensureVisible(cible.last);
  await tester.pump();
}

/// Taps the widget showing [texte], scrolling to it first if needed.
Future<void> toucher(WidgetTester tester, String texte) async {
  await voir(tester, find.text(texte));
  final cible = find.text(texte).last;
  await tester.pump();
  await tester.tap(cible);
  await laisserFiler(tester);
}
