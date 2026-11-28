import 'package:flutter/material.dart';

import '../app/etat_app.dart';
import '../l10n/app_localizations.dart';
import 'accueil/ecran_accueil.dart';
import 'composants.dart';
import 'cours/ecran_catalogue.dart';
import 'envoi/ecran_envoi.dart';
import 'suivi/ecran_tableau_de_bord.dart';
import 'theme_tokam.dart';

/// App shell: four places, always in the same order, each with an icon and a
/// label. The demonstration ribbon sits above everything when demo data is
/// loaded, so it can never be mistaken for field results.
class Coquille extends StatefulWidget {
  const Coquille({this.ongletInitial = 0, super.key});

  final int ongletInitial;

  /// Lets a screen switch tab (e.g. the home card "3 séances en attente").
  static void allerA(BuildContext context, int onglet) =>
      context.findAncestorStateOfType<_CoquilleState>()?._choisir(onglet);

  static const int accueil = 0;
  static const int cours = 1;
  static const int suivi = 2;
  static const int envoi = 3;

  @override
  State<Coquille> createState() => _CoquilleState();
}

class _CoquilleState extends State<Coquille> {
  late int _onglet = widget.ongletInitial;

  void _choisir(int onglet) => setState(() => _onglet = onglet);

  @override
  Widget build(BuildContext context) {
    final l = AppLocalizations.of(context);
    final etat = FournisseurEtat.de(context);

    final pages = const [
      EcranAccueil(),
      EcranCatalogue(),
      EcranTableauDeBord(),
      EcranEnvoi(),
    ];

    return Scaffold(
      body: Column(
        children: [
          if (etat.demonstration)
            const SafeArea(bottom: false, child: BandeauDemonstration()),
          Expanded(
            child: MediaQuery.removePadding(
              context: context,
              removeTop: etat.demonstration,
              child: AnimatedSwitcher(
                duration: Tokam.animation,
                switchInCurve: Tokam.courbe,
                transitionBuilder: (enfant, animation) => FadeTransition(
                  opacity: animation,
                  child: SlideTransition(
                    position: Tween(
                      begin: const Offset(0, 0.02),
                      end: Offset.zero,
                    ).animate(animation),
                    child: enfant,
                  ),
                ),
                child: KeyedSubtree(
                  key: ValueKey(_onglet),
                  child: pages[_onglet],
                ),
              ),
            ),
          ),
        ],
      ),
      bottomNavigationBar: NavigationBar(
        selectedIndex: _onglet,
        onDestinationSelected: _choisir,
        destinations: [
          NavigationDestination(
            icon: const Icon(Icons.home_outlined),
            selectedIcon: const Icon(Icons.home_rounded),
            label: l.navAccueil,
          ),
          NavigationDestination(
            icon: const Icon(Icons.menu_book_outlined),
            selectedIcon: const Icon(Icons.menu_book_rounded),
            label: l.navCours,
          ),
          NavigationDestination(
            icon: const Icon(Icons.insights_outlined),
            selectedIcon: const Icon(Icons.insights_rounded),
            label: l.navSuivi,
          ),
          NavigationDestination(
            icon: Badge(
              isLabelVisible: etat.enAttente > 0,
              smallSize: 14,
              backgroundColor: Tokam.brique,
              child: Icon(
                etat.enAttente > 0
                    ? Icons.cloud_upload_outlined
                    : Icons.cloud_done_outlined,
              ),
            ),
            selectedIcon: Icon(
              etat.enAttente > 0
                  ? Icons.cloud_upload_rounded
                  : Icons.cloud_done_rounded,
            ),
            label: l.navEnvoi,
          ),
        ],
      ),
    );
  }
}
