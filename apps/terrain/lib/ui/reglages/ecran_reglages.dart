import 'package:flutter/material.dart';

import '../../app/etat_app.dart';
import '../../domain/langue.dart';
import '../../l10n/app_localizations.dart';
import '../choix.dart';
import '../composants.dart';
import '../libelles.dart';
import '../logo_tokam.dart';
import '../theme_tokam.dart';

/// Settings: interface language and the demonstration data set.
class EcranReglages extends StatelessWidget {
  const EcranReglages({super.key});

  static const String version = '2.0.0';

  @override
  Widget build(BuildContext context) {
    final l = AppLocalizations.of(context);
    final etat = FournisseurEtat.de(context);
    final theme = Theme.of(context);
    final actuelle = Localizations.localeOf(context).languageCode;

    return Scaffold(
      appBar: AppBar(title: Text(l.reglagesTitre)),
      body: SafeArea(
        child: ListView(
          padding: const EdgeInsets.fromLTRB(20, 0, 20, 32),
          children: [
            ChoixUnique<String>(
              titre: l.reglagesLangue,
              valeur: actuelle,
              onChange: (code) => etat.changerLangue(Locale(code)),
              options: [
                for (final langue in Langue.values)
                  OptionChoix(
                    langue.code,
                    l.langue(langue),
                    Icons.translate_rounded,
                  ),
              ],
            ),
            const SizedBox(height: 28),
            Carte(
              couleur: Tokam.safranPale,
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  TitreSection(
                    texte: l.reglagesDemo,
                    icone: Icons.science_rounded,
                    couleur: Tokam.encre,
                  ),
                  Text(
                    etat.demonstration
                        ? l.reglagesDemoActive
                        : l.accueilDemoExplication,
                    style: theme.textTheme.bodyMedium,
                  ),
                  if (!etat.demonstration) ...[
                    const SizedBox(height: 16),
                    BoutonSecondaire(
                      libelle: l.accueilInstallerDemo,
                      icone: Icons.download_for_offline_rounded,
                      couleur: Tokam.encre,
                      onPressed: etat.installerDemonstration,
                    ),
                  ],
                ],
              ),
            ),
            const SizedBox(height: 28),
            const Center(child: LogoTokam(hauteur: 56)),
            const SizedBox(height: 12),
            Text(
              l.reglagesAPropos(version),
              textAlign: TextAlign.center,
              style: theme.textTheme.bodySmall,
            ),
          ],
        ),
      ),
    );
  }
}
