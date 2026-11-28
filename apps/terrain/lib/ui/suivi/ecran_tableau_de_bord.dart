import 'package:flutter/material.dart';

import '../../app/etat_app.dart';
import '../../domain/indicateurs.dart';
import '../../domain/module.dart';
import '../../l10n/app_localizations.dart';
import '../composants.dart';
import '../frise.dart';
import '../libelles.dart';
import '../theme_tokam.dart';
import 'ecran_parent.dart';

/// Relay dashboard, on the device and offline: the group's reach, attendance,
/// progress through the cycle, fidelity to the guide, certificates and alerts.
class EcranTableauDeBord extends StatelessWidget {
  const EcranTableauDeBord({super.key});

  @override
  Widget build(BuildContext context) {
    final l = AppLocalizations.of(context);
    final etat = FournisseurEtat.de(context);
    final ind = etat.indicateurs;
    final theme = Theme.of(context);

    return Scaffold(
      appBar: AppBar(title: Text(l.suiviTitre)),
      body: SafeArea(
        child: ind == null
            ? Center(
                child: Padding(
                  padding: const EdgeInsets.all(24),
                  child: Text(
                    l.accueilAucunGroupe,
                    style: theme.textTheme.bodyLarge,
                  ),
                ),
              )
            : ListView(
                padding: const EdgeInsets.fromLTRB(20, 0, 20, 32),
                children: [
                  Text(etat.groupe!.nom, style: theme.textTheme.headlineMedium),
                  Row(
                    children: [
                      const Icon(
                        Icons.wifi_off_rounded,
                        size: 22,
                        color: Tokam.encreDouce,
                      ),
                      const SizedBox(width: 6),
                      Expanded(
                        child: Text(
                          l.suiviCalculLocal,
                          style: theme.textTheme.bodySmall,
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 16),
                  _Grille(ind: ind),
                  const SizedBox(height: 16),
                  Carte(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        TitreSection(
                          texte: l.suiviFrise,
                          icone: Icons.timeline_rounded,
                          couleur: Tokam.feuille,
                        ),
                        FriseCycle(
                          cycle: ind.cycle,
                          etats: ind.etats,
                          prochain: ind.prochainModule,
                        ),
                        const SizedBox(height: 10),
                        const LegendeFrise(),
                      ],
                    ),
                  ),
                  const SizedBox(height: 16),
                  Carte(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        TitreSection(
                          texte: l.suiviAssiduiteParSeance,
                          icone: Icons.bar_chart_rounded,
                        ),
                        if (ind.assiduite.isEmpty)
                          Text(
                            l.suiviAucuneSeance,
                            style: theme.textTheme.bodySmall,
                          )
                        else
                          _Histogramme(assiduite: ind.assiduite),
                      ],
                    ),
                  ),
                  const SizedBox(height: 20),
                  TitreSection(
                    texte: l.suiviParents,
                    icone: Icons.groups_rounded,
                  ),
                  for (final (i, suivi) in ind.parents.indexed)
                    _LigneParent(numero: i + 1, suivi: suivi, cycle: ind.cycle),
                ],
              ),
      ),
    );
  }
}

class _Grille extends StatelessWidget {
  const _Grille({required this.ind});

  final IndicateursGroupe ind;

  @override
  Widget build(BuildContext context) {
    final l = AppLocalizations.of(context);
    String taux(double? v) =>
        v == null ? l.kpiAucun : l.kpiPourcent(pourcent(v));
    final tuiles = [
      Indicateur(
        valeur: '${ind.parentsInscrits}',
        libelle: l.kpiParents,
        icone: Icons.people_alt_rounded,
      ),
      Indicateur(
        valeur: taux(ind.assiduiteMoyenne),
        libelle: l.kpiAssiduite,
        icone: Icons.how_to_reg_rounded,
        couleur: Tokam.feuille,
        progression: ind.assiduiteMoyenne,
      ),
      Indicateur(
        valeur: '${ind.modulesTermines}/${ind.cycle.length}',
        libelle: l.kpiCompletion,
        icone: Icons.school_rounded,
        couleur: Tokam.feuille,
        progression: ind.tauxCompletion,
      ),
      Indicateur(
        valeur: taux(ind.fideliteMoyenne),
        libelle: l.kpiFidelite,
        icone: Icons.verified_rounded,
        progression: ind.fideliteMoyenne,
      ),
      Indicateur(
        valeur: '${ind.parentsAJour}',
        libelle: l.kpiAJour,
        icone: Icons.trending_up_rounded,
        couleur: Tokam.feuille,
      ),
      Indicateur(
        valeur: '${ind.certificats}',
        libelle: l.kpiCertificats,
        icone: Icons.workspace_premium_rounded,
        couleur: Tokam.safran,
      ),
      Indicateur(
        valeur: '${ind.alertesTransmises}',
        libelle: l.kpiAlertes,
        icone: Icons.shield_rounded,
        couleur: Tokam.brique,
      ),
    ];
    return LayoutBuilder(
      builder: (context, contraintes) {
        final colonnes = contraintes.maxWidth > 560 ? 3 : 2;
        final largeur = (contraintes.maxWidth - 12 * (colonnes - 1)) / colonnes;
        return Wrap(
          spacing: 12,
          runSpacing: 12,
          children: [
            for (final t in tuiles) SizedBox(width: largeur, child: t),
          ],
        );
      },
    );
  }
}

/// Attendance per closed session, as bars. Hand-drawn rather than a chart
/// package: nothing to download, nothing to weigh on the APK.
class _Histogramme extends StatelessWidget {
  const _Histogramme({required this.assiduite});

  final List<AssiduiteSeance> assiduite;

  @override
  Widget build(BuildContext context) {
    final l = AppLocalizations.of(context);
    final theme = Theme.of(context);
    return SizedBox(
      height: 190,
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.end,
        children: [
          for (final a in assiduite)
            Expanded(
              child: Semantics(
                label:
                    '${l.module(codeModule(a.seance.moduleNumero))} : '
                    '${a.presents}/${a.inscrits}',
                child: Padding(
                  padding: const EdgeInsets.symmetric(horizontal: 3),
                  child: Column(
                    mainAxisAlignment: MainAxisAlignment.end,
                    children: [
                      FittedBox(
                        child: Text(
                          '${a.presents}',
                          style: theme.textTheme.labelMedium,
                        ),
                      ),
                      const SizedBox(height: 4),
                      TweenAnimationBuilder<double>(
                        tween: Tween(begin: 0, end: a.taux),
                        duration: const Duration(milliseconds: 700),
                        curve: Tokam.courbe,
                        builder: (context, v, _) => Container(
                          height: 4 + 110 * v,
                          decoration: BoxDecoration(
                            color: a.taux >= 0.8
                                ? Tokam.feuille
                                : (a.taux >= 0.6 ? Tokam.safran : Tokam.brique),
                            borderRadius: const BorderRadius.vertical(
                              top: Radius.circular(8),
                            ),
                          ),
                        ),
                      ),
                      const SizedBox(height: 6),
                      FittedBox(
                        child: Text(
                          codeModule(a.seance.moduleNumero),
                          style: theme.textTheme.labelMedium,
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            ),
        ],
      ),
    );
  }
}

class _LigneParent extends StatelessWidget {
  const _LigneParent({
    required this.numero,
    required this.suivi,
    required this.cycle,
  });

  final int numero;
  final SuiviParent suivi;
  final List<num> cycle;

  @override
  Widget build(BuildContext context) {
    final l = AppLocalizations.of(context);
    final theme = Theme.of(context);
    final manquees = suivi.seancesTenues - suivi.seancesSuivies;
    final (couleur, etiquette, icone) = suivi.certifie
        ? (Tokam.safran, l.parentCertifie, Icons.workspace_premium_rounded)
        : manquees == 0
        ? (Tokam.feuille, l.parentAJour, Icons.check_circle_rounded)
        : (Tokam.brique, l.parentManquees(manquees), Icons.event_busy_rounded);
    return Padding(
      padding: const EdgeInsets.only(bottom: 10),
      child: Carte(
        padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
        onTap: () => Navigator.of(context).push(
          MaterialPageRoute<void>(
            builder: (_) =>
                EcranParent(numero: numero, suivi: suivi, cycle: cycle),
          ),
        ),
        child: Row(
          children: [
            CircleAvatar(
              radius: 24,
              backgroundColor: Tokam.indigoPale,
              child: Text('$numero', style: theme.textTheme.titleMedium),
            ),
            const SizedBox(width: 14),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(l.parentN(numero), style: theme.textTheme.titleMedium),
                  Text(
                    l.parentSeances(suivi.seancesSuivies, suivi.seancesTenues),
                    style: theme.textTheme.bodySmall,
                  ),
                  const SizedBox(height: 6),
                  Pastille(texte: etiquette, couleur: couleur, icone: icone),
                ],
              ),
            ),
            const Icon(Icons.chevron_right_rounded, size: 30),
          ],
        ),
      ),
    );
  }
}
