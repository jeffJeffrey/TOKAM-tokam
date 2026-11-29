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

  static const String version = '2.1.0';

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
            const _CarteCompte(),
            const SizedBox(height: 28),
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

/// The signed-in relay, the workspace, and the sign-out that empties the
/// shared phone of every parent record.
class _CarteCompte extends StatelessWidget {
  const _CarteCompte();

  Future<void> _deconnecter(BuildContext context) async {
    final etat = FournisseurEtat.lire(context);
    final l = AppLocalizations.of(context);
    final nav = Navigator.of(context);
    final restant = await etat.deconnecter();
    if (restant == 0) {
      nav.popUntil((route) => route.isFirst);
      return;
    }
    if (!context.mounted) return;
    final forcer = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        icon: const Icon(Icons.cloud_off_rounded, size: 40),
        title: Text(l.compteDeconnexion),
        content: Text(l.compteEnAttente(restant)),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(context).pop(false),
            child: Text(l.compteAnnuler),
          ),
          FilledButton(
            style: FilledButton.styleFrom(backgroundColor: Tokam.brique),
            onPressed: () => Navigator.of(context).pop(true),
            child: Text(l.compteDeconnecterQuandMeme),
          ),
        ],
      ),
    );
    if (forcer != true) return;
    await etat.deconnecter(forcer: true);
    nav.popUntil((route) => route.isFirst);
  }

  @override
  Widget build(BuildContext context) {
    final l = AppLocalizations.of(context);
    final etat = FournisseurEtat.de(context);
    final theme = Theme.of(context);
    final p = etat.profil;
    return Carte(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          TitreSection(
            texte: l.compteTitre,
            icone: Icons.account_circle_rounded,
          ),
          if (p != null) ...[
            Text(p.nom, style: theme.textTheme.titleMedium),
            Text(
              [p.email, p.commune].whereType<String>().join(' · '),
              style: theme.textTheme.bodyMedium,
            ),
            const SizedBox(height: 8),
            Wrap(
              spacing: 8,
              runSpacing: 8,
              children: [
                Pastille(
                  texte: l.compteEspace(p.espaceNom),
                  couleur: Tokam.indigo,
                  icone: Icons.cloud_done_rounded,
                ),
                if (p.demonstration)
                  Pastille(
                    texte: l.compteDemo,
                    couleur: Tokam.encre,
                    icone: Icons.science_rounded,
                  ),
              ],
            ),
            const SizedBox(height: 12),
            Text(l.compteDeconnexionAide, style: theme.textTheme.bodySmall),
          ] else
            Text(l.compteSansCompte, style: theme.textTheme.bodyMedium),
          const SizedBox(height: 16),
          BoutonSecondaire(
            libelle: p != null ? l.compteDeconnexion : l.compteSeConnecter,
            icone: p != null ? Icons.logout_rounded : Icons.login_rounded,
            couleur: p != null ? Tokam.brique : Tokam.indigo,
            onPressed: () => _deconnecter(context),
          ),
        ],
      ),
    );
  }
}
