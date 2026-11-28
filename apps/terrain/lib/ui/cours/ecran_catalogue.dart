import 'package:flutter/material.dart';

import '../../app/etat_app.dart';
import '../../data/depot_contenu.dart';
import '../../domain/indicateurs.dart';
import '../../l10n/app_localizations.dart';
import '../composants.dart';
import '../frise.dart';
import '../libelles.dart';
import '../theme_tokam.dart';
import 'ecran_module.dart';

/// Course space: every module of the guide, with the group's progress.
class EcranCatalogue extends StatelessWidget {
  const EcranCatalogue({super.key});

  @override
  Widget build(BuildContext context) {
    final l = AppLocalizations.of(context);
    final etat = FournisseurEtat.de(context);
    final ind = etat.indicateurs;
    final entrees = etat.catalogue;

    return Scaffold(
      appBar: AppBar(title: Text(l.coursTitre)),
      body: SafeArea(
        child: ListView.separated(
          padding: const EdgeInsets.fromLTRB(20, 4, 20, 32),
          itemCount: entrees.length + 1,
          separatorBuilder: (_, _) => const SizedBox(height: 12),
          itemBuilder: (context, index) {
            if (index == 0) {
              return Padding(
                padding: const EdgeInsets.only(bottom: 8),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      l.coursSousTitre,
                      style: Theme.of(context).textTheme.bodyLarge,
                    ),
                    if (ind != null) ...[
                      const SizedBox(height: 16),
                      FriseCycle(
                        cycle: ind.cycle,
                        etats: ind.etats,
                        prochain: ind.prochainModule,
                      ),
                      const SizedBox(height: 10),
                      const LegendeFrise(),
                    ],
                  ],
                ),
              );
            }
            final entree = entrees[index - 1];
            final etatModule =
                ind?.etats[entree.numero] ?? EtatModule.nonCommence;
            return _CarteModule(
              entree: entree,
              etat: etatModule,
              prochain: ind?.prochainModule == entree.numero,
              horsCycle: !etat.cycle.contains(entree.numero),
            );
          },
        ),
      ),
    );
  }
}

class _CarteModule extends StatelessWidget {
  const _CarteModule({
    required this.entree,
    required this.etat,
    required this.prochain,
    required this.horsCycle,
  });

  final EntreeCatalogue entree;
  final EtatModule etat;
  final bool prochain;
  final bool horsCycle;

  @override
  Widget build(BuildContext context) {
    final l = AppLocalizations.of(context);
    final theme = Theme.of(context);
    final module = entree.module;

    if (entree.erreur != null) {
      return Carte(
        couleur: Tokam.briquePale,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            TitreSection(
              texte: l.coursIllisible,
              icone: Icons.error_rounded,
              couleur: Tokam.brique,
            ),
            Text(entree.erreur!, style: theme.textTheme.bodySmall),
          ],
        ),
      );
    }

    final couleurEtat = switch (etat) {
      EtatModule.termine => Tokam.feuille,
      EtatModule.enCours => Tokam.safran,
      EtatModule.nonCommence => Tokam.encreDouce,
    };

    return Card(
      clipBehavior: Clip.antiAlias,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(Tokam.rayonCarte),
        side: BorderSide(
          color: prochain ? Tokam.indigo : Tokam.trame,
          width: prochain ? Tokam.trait : 1.5,
        ),
      ),
      child: InkWell(
        onTap: module == null
            ? null
            : () => Navigator.of(context).push(
                MaterialPageRoute<void>(
                  builder: (_) => EcranModule(module: module),
                ),
              ),
        child: Padding(
          padding: const EdgeInsets.all(16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  _Numero(code: entree.etape.code, couleur: couleurEtat),
                  const SizedBox(width: 14),
                  Expanded(
                    child: Text(
                      entree.titre,
                      style: theme.textTheme.titleMedium,
                    ),
                  ),
                  if (module != null)
                    const Icon(Icons.chevron_right_rounded, size: 30),
                ],
              ),
              const SizedBox(height: 12),
              Wrap(
                spacing: 8,
                runSpacing: 6,
                children: [
                  Pastille(
                    texte: l.etat(etat),
                    couleur: couleurEtat,
                    icone: iconeEtat(etat),
                  ),
                  if (horsCycle)
                    Pastille(texte: l.coursHorsCycle, couleur: Tokam.indigo),
                  if (module != null)
                    Pastille(
                      texte: l.minutesCourt(module.dureeTotaleMinutes),
                      couleur: Tokam.indigo,
                      icone: Icons.schedule_rounded,
                    )
                  else
                    Pastille(
                      texte: l.coursATranscrire,
                      couleur: Tokam.brique,
                      icone: Icons.edit_note_rounded,
                    ),
                ],
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _Numero extends StatelessWidget {
  const _Numero({required this.code, required this.couleur});

  final String code;
  final Color couleur;

  @override
  Widget build(BuildContext context) {
    return Container(
      width: 56,
      height: 56,
      alignment: Alignment.center,
      decoration: BoxDecoration(
        color: couleur.withValues(alpha: 0.14),
        borderRadius: BorderRadius.circular(18),
      ),
      child: code == 'Fin'
          ? Icon(Icons.flag_rounded, color: couleur, size: 30)
          : Text(
              code,
              style: Theme.of(
                context,
              ).textTheme.headlineMedium?.copyWith(color: couleur),
            ),
    );
  }
}
