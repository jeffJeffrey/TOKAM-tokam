import 'dart:async';

import 'package:flutter/widgets.dart';

import '../data/base_locale.dart';
import '../data/depot_contenu.dart';
import '../data/depot_session.dart';
import '../data/depot_sync.dart';
import '../data/jeu_de_demonstration.dart';
import '../data/reglages.dart';
import '../domain/indicateurs.dart';
import '../domain/programme.dart';

/// Application state shared by every screen: the local stores, the catalogue,
/// the active group and the outgoing queue.
///
/// Everything is local. The only network path in the whole app is
/// [envoyerSiPossible], and it is opportunistic: it never blocks a screen and a
/// failure simply leaves the queue as it was.
class EtatApp extends ChangeNotifier {
  EtatApp({
    required this.base,
    this.contenu = const DepotContenu(),
    TransportSync? transport,
    this.envoiAutomatique = true,
  }) : depot = DepotSession(base),
       reglages = Reglages(base) {
    sync = DepotSync(base, reglages, transport: transport);
  }

  final BaseLocale base;
  final DepotSession depot;
  final Reglages reglages;
  final DepotContenu contenu;
  late final DepotSync sync;
  final bool envoiAutomatique;

  List<EntreeCatalogue> catalogue = const [];
  List<GroupeLigne> groupes = const [];
  GroupeLigne? groupe;
  IndicateursGroupe? indicateurs;
  int enAttente = 0;
  bool demonstration = false;
  bool envoiEnCours = false;
  ResultatEnvoi? dernierEnvoi;
  Locale? langueInterface;
  bool pret = false;

  Timer? _minuterieSync;

  List<num> get cycle => Programme.numeros;

  EntreeCatalogue? entree(num numero) {
    for (final e in catalogue) {
      if (e.numero == numero) return e;
    }
    return null;
  }

  Future<void> demarrer() async {
    catalogue = await contenu.chargerCatalogue();
    final code = await reglages.langueInterface();
    if (code != null) langueInterface = Locale(code);
    await reglages.appareilId();
    await rafraichir();
    pret = true;
    notifyListeners();
    if (envoiAutomatique) {
      _minuterieSync = Timer.periodic(
        const Duration(minutes: 2),
        (_) => unawaited(envoyerSiPossible()),
      );
      unawaited(envoyerSiPossible());
    }
  }

  /// Re-reads everything the screens show. Cheap: a few hundred rows at most.
  Future<void> rafraichir() async {
    groupes = await depot.listerGroupes();
    final actif = await reglages.groupeActif();
    groupe =
        groupes.where((g) => g.id == actif).firstOrNull ?? groupes.firstOrNull;
    indicateurs = groupe == null
        ? null
        : await depot.indicateursDuGroupe(groupe!.id, cycle: cycle);
    enAttente = await sync.nombreEnAttente();
    demonstration = await reglages.demonstrationActive();
    notifyListeners();
  }

  Future<void> choisirGroupe(String id) async {
    await reglages.definirGroupeActif(id);
    await rafraichir();
  }

  Future<void> creerGroupe({
    required String id,
    required String nom,
    required String langue,
    required String commune,
  }) async {
    await depot.creerGroupe(id: id, nom: nom, langue: langue, commune: commune);
    await reglages.definirCommune(commune);
    await choisirGroupe(id);
  }

  Future<void> installerDemonstration() async {
    await JeuDeDemonstration(depot, reglages).installer();
    await rafraichir();
  }

  Future<void> changerLangue(Locale locale) async {
    langueInterface = locale;
    await reglages.definirLangueInterface(locale.languageCode);
    notifyListeners();
  }

  /// Opportunistic send: called on a timer, on app resume and after a session
  /// is closed. Silent on failure — the indicator keeps showing what waits.
  Future<ResultatEnvoi?> envoyerSiPossible({bool manuel = false}) async {
    if (envoiEnCours) return null;
    if (!manuel && enAttente == 0) {
      enAttente = await sync.nombreEnAttente();
      if (enAttente == 0 && (await sync.alertesEnAttente()).isEmpty) {
        return null;
      }
    }
    envoiEnCours = true;
    notifyListeners();
    try {
      final resultat = await sync.envoyer();
      if (manuel || resultat.issue == IssueEnvoi.envoye) {
        dernierEnvoi = resultat;
      }
      return resultat;
    } finally {
      envoiEnCours = false;
      await rafraichir();
    }
  }

  @override
  void dispose() {
    _minuterieSync?.cancel();
    super.dispose();
  }
}

/// Makes [EtatApp] reachable from any widget below the app root.
class FournisseurEtat extends InheritedNotifier<EtatApp> {
  const FournisseurEtat({
    required EtatApp etat,
    required super.child,
    super.key,
  }) : super(notifier: etat);

  static EtatApp de(BuildContext context) =>
      context.dependOnInheritedWidgetOfExactType<FournisseurEtat>()!.notifier!;

  /// Without subscribing: for callbacks.
  static EtatApp lire(BuildContext context) =>
      context.getInheritedWidgetOfExactType<FournisseurEtat>()!.notifier!;
}
