import 'dart:async';

import 'package:flutter/widgets.dart';

import '../data/base_locale.dart';
import '../data/depot_compte.dart';
import '../data/depot_contenu.dart';
import '../data/depot_session.dart';
import '../data/depot_sync.dart';
import '../data/jeu_de_demonstration.dart';
import '../data/reglages.dart';
import '../domain/indicateurs.dart';
import '../domain/programme.dart';

/// Where the relay stands on this device: signed out, PIN to create, locked
/// (shared phone left idle) or in.
enum Acces { deconnecte, pinACreer, verrouille, ouvert }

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
    final t = transport ?? const TransportHttp();
    sync = DepotSync(base, reglages, transport: t);
    compte = DepotCompte(base, reglages, t);
  }

  /// Background time after which the PIN is asked again.
  static const Duration verrouAuRetour = Duration(minutes: 2);

  final BaseLocale base;
  final DepotSession depot;
  final Reglages reglages;
  final DepotContenu contenu;
  late final DepotSync sync;
  late final DepotCompte compte;
  Acces acces = Acces.deconnecte;
  ProfilRelais? profil;
  DateTime? _enFondDepuis;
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
    acces = await _accesInitial();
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
    profil = await reglages.profil();
    notifyListeners();
  }

  Future<Acces> _accesInitial() async {
    if (await reglages.cleAppareil() == null) {
      // Offline exploration of the demonstration data needs no account.
      return demonstration && profil == null ? Acces.ouvert : Acces.deconnecte;
    }
    return await reglages.pinDefini() ? Acces.verrouille : Acces.pinACreer;
  }

  /* ------------------------------------------------------------ account */

  Future<ResultatConnexion> connecter(String identifiant, String motDePasse) =>
      _apresConnexion(compte.connecter(identifiant, motDePasse));

  Future<ResultatConnexion> activerCode(String code) =>
      _apresConnexion(compte.activer(code));

  Future<ResultatConnexion> _apresConnexion(
    Future<ResultatConnexion> tentative,
  ) async {
    final r = await tentative;
    if (!r.reussie) return r;
    // The demonstration account loads the demonstration workspace's groups.
    if (r.profil!.demonstration) await installerDemonstration();
    await rafraichir();
    acces = await reglages.pinDefini() ? Acces.ouvert : Acces.pinACreer;
    notifyListeners();
    return r;
  }

  /// Explore the demonstration data with no network and no account.
  Future<void> explorerHorsLigne() async {
    await installerDemonstration();
    acces = Acces.ouvert;
    notifyListeners();
  }

  Future<void> definirPin(String pin) async {
    await reglages.definirPin(pin);
    acces = Acces.ouvert;
    notifyListeners();
  }

  Future<bool> deverrouiller(String pin) async {
    final ok = await reglages.verifierPin(pin);
    if (ok) {
      acces = Acces.ouvert;
      notifyListeners();
    }
    return ok;
  }

  /// Locks the app behind the PIN (idle phone, app left in the background).
  Future<void> verrouiller() async {
    if (acces != Acces.ouvert || !await reglages.pinDefini()) return;
    acces = Acces.verrouille;
    notifyListeners();
  }

  /// Forgotten PIN: the relay proves who they are again with the password.
  /// The parents' data stays if the same relay signs back in.
  Future<void> pinOublie() async {
    await reglages.oublierCleEtPin();
    acces = Acces.deconnecte;
    notifyListeners();
  }

  void mettreEnFond() => _enFondDepuis = DateTime.now();

  Future<void> revenir() async {
    final depuis = _enFondDepuis;
    _enFondDepuis = null;
    if (depuis != null && DateTime.now().difference(depuis) >= verrouAuRetour) {
      await verrouiller();
    }
  }

  /// Signs out: sends what waits, revokes the key, then purges every parent
  /// record from this (shared) phone. Returns the number of sessions that
  /// could not be sent; nothing is purged then unless [forcer] is set.
  Future<int> deconnecter({bool forcer = false}) async {
    await envoyerSiPossible(manuel: true);
    final restant = await sync.nombreEnAttente();
    if (restant > 0 && !forcer) return restant;
    await compte.revoquerCle();
    await compte.purgerDonneesParents();
    await reglages.oublierConnexion();
    acces = Acces.deconnecte;
    dernierEnvoi = null;
    await rafraichir();
    return 0;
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
