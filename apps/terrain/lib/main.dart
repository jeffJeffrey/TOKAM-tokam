import 'dart:async';

import 'package:flutter/material.dart';

import 'app/etat_app.dart';
import 'app/localisation.dart';
import 'data/base_locale.dart';
import 'l10n/app_localizations.dart';
import 'ui/acces/portail.dart';
import 'ui/demarrage.dart';
import 'ui/theme_tokam.dart';

void main() {
  WidgetsFlutterBinding.ensureInitialized();
  runApp(AppTokam(etat: EtatApp(base: BaseLocale())));
}

/// Root widget. Nothing in the startup path touches a network: the app must be
/// usable in airplane mode from the very first launch.
class AppTokam extends StatefulWidget {
  const AppTokam({required this.etat, this.accueil, super.key});

  final EtatApp etat;

  /// Replaces the startup screen — used by the screenshot tests.
  final Widget? accueil;

  @override
  State<AppTokam> createState() => _AppTokamState();
}

class _AppTokamState extends State<AppTokam> with WidgetsBindingObserver {
  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    super.dispose();
  }

  /// Coming back to the app is a good moment to try the queue: the relay may
  /// just have walked into network coverage.
  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state == AppLifecycleState.paused) widget.etat.mettreEnFond();
    if (state == AppLifecycleState.resumed && widget.etat.pret) {
      unawaited(widget.etat.revenir());
      unawaited(widget.etat.envoyerSiPossible());
    }
  }

  @override
  Widget build(BuildContext context) {
    return FournisseurEtat(
      etat: widget.etat,
      child: ListenableBuilder(
        listenable: widget.etat,
        builder: (context, _) => MaterialApp(
          onGenerateTitle: (context) => AppLocalizations.of(context).appTitre,
          debugShowCheckedModeBanner: false,
          theme: themeTokam(),
          locale: widget.etat.langueInterface,
          supportedLocales: AppLocalizations.supportedLocales,
          localizationsDelegates: delegatesTokam,
          localeResolutionCallback: resoudreLocale,
          builder: (context, enfant) => Verrou(child: enfant),
          home:
              widget.accueil ??
              Demarrage(etat: widget.etat, ensuite: (_) => const Portail()),
        ),
      ),
    );
  }
}
