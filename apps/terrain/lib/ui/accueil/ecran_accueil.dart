import 'package:flutter/material.dart';

import '../../app/etat_app.dart';
import '../../data/depot_contenu.dart';
import '../../domain/module.dart';
import '../../l10n/app_localizations.dart';
import '../alerte/ecran_alerte.dart';
import '../composants.dart';
import '../coquille.dart';
import '../cours/ecran_preparer.dart';
import '../frise.dart';
import '../groupe/ecran_groupe.dart';
import '../libelles.dart';
import '../logo_tokam.dart';
import '../reglages/ecran_reglages.dart';
import '../session/parcours_seance.dart';
import '../theme_tokam.dart';

/// Home: the group, the next session and one big button to start it.
class EcranAccueil extends StatelessWidget {
  const EcranAccueil({super.key});

  @override
  Widget build(BuildContext context) {
    final l = AppLocalizations.of(context);
    final etat = FournisseurEtat.de(context);
    final groupe = etat.groupe;

    return Scaffold(
      appBar: AppBar(
        titleSpacing: 20,
        title: Row(
          children: [
            const LogoTokam(hauteur: 36),
            const SizedBox(width: 12),
            Flexible(child: Text(l.appTitre, overflow: TextOverflow.ellipsis)),
          ],
        ),
        actions: [
          IconButton(
            tooltip: l.accueilReglages,
            icon: const Icon(Icons.settings_rounded),
            onPressed: () => Navigator.of(context).push(
              MaterialPageRoute<void>(builder: (_) => const EcranReglages()),
            ),
          ),
          const SizedBox(width: 8),
        ],
      ),
      body: SafeArea(
        child: groupe == null
            ? const _SansGroupe()
            : ListView(
                padding: const EdgeInsets.fromLTRB(20, 8, 20, 32),
                children: [
                  _EnTeteGroupe(nom: groupe.nom, commune: groupe.commune),
                  const SizedBox(height: 16),
                  const _CarteProchaineSeance(),
                  const SizedBox(height: 16),
                  const _CarteProgression(),
                  const SizedBox(height: 16),
                  const _CarteEnvoi(),
                  const SizedBox(height: 24),
                  BoutonSecondaire(
                    libelle: l.accueilSignaler,
                    icone: Icons.shield_rounded,
                    couleur: Tokam.brique,
                    onPressed: () => Navigator.of(context).push(
                      MaterialPageRoute<void>(
                        builder: (_) => const EcranAlerte(),
                      ),
                    ),
                  ),
                ],
              ),
      ),
    );
  }
}

class _EnTeteGroupe extends StatelessWidget {
  const _EnTeteGroupe({required this.nom, required this.commune});

  final String nom;
  final String commune;

  @override
  Widget build(BuildContext context) {
    final l = AppLocalizations.of(context);
    final etat = FournisseurEtat.de(context);
    final theme = Theme.of(context);
    return Row(
      children: [
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(l.accueilBonjour, style: theme.textTheme.bodySmall),
              Text(nom, style: theme.textTheme.headlineMedium),
              const SizedBox(height: 4),
              Row(
                children: [
                  const Icon(
                    Icons.place_rounded,
                    size: 22,
                    color: Tokam.brique,
                  ),
                  const SizedBox(width: 4),
                  Flexible(
                    child: Text(
                      '$commune · ${l.accueilParents(etat.indicateurs?.parentsInscrits ?? 0)}',
                      style: theme.textTheme.bodySmall,
                    ),
                  ),
                ],
              ),
            ],
          ),
        ),
        if (etat.groupes.length > 1)
          IconButton(
            tooltip: l.accueilChangerGroupe,
            icon: const Icon(Icons.swap_horiz_rounded),
            onPressed: () => _choisirGroupe(context),
          ),
      ],
    );
  }

  Future<void> _choisirGroupe(BuildContext context) async {
    final etat = FournisseurEtat.lire(context);
    final l = AppLocalizations.of(context);
    final choisi = await showModalBottomSheet<String>(
      context: context,
      builder: (context) => SafeArea(
        child: ListView(
          shrinkWrap: true,
          padding: const EdgeInsets.fromLTRB(20, 0, 20, 20),
          children: [
            Text(
              l.accueilChangerGroupe,
              style: Theme.of(context).textTheme.titleLarge,
            ),
            const SizedBox(height: 12),
            for (final g in etat.groupes)
              Padding(
                padding: const EdgeInsets.only(bottom: 12),
                child: BoutonSecondaire(
                  libelle: '${g.nom} — ${g.commune}',
                  icone: g.id == etat.groupe?.id
                      ? Icons.radio_button_checked_rounded
                      : Icons.groups_rounded,
                  onPressed: () => Navigator.of(context).pop(g.id),
                ),
              ),
            BoutonSecondaire(
              libelle: l.accueilCreerGroupe,
              icone: Icons.group_add_rounded,
              onPressed: () => Navigator.of(context).pop('+'),
            ),
          ],
        ),
      ),
    );
    if (choisi == null || !context.mounted) return;
    if (choisi == '+') {
      await Navigator.of(
        context,
      ).push(MaterialPageRoute<void>(builder: (_) => const EcranGroupe()));
    } else {
      await etat.choisirGroupe(choisi);
    }
  }
}

/// The hero card: next module of the cycle, and the session's one button.
class _CarteProchaineSeance extends StatelessWidget {
  const _CarteProchaineSeance();

  @override
  Widget build(BuildContext context) {
    final l = AppLocalizations.of(context);
    final etat = FournisseurEtat.de(context);
    final theme = Theme.of(context);
    final prochain = etat.indicateurs?.prochainModule;

    if (prochain == null) {
      return Carte(
        couleur: Tokam.feuillePale,
        child: Row(
          children: [
            const Icon(
              Icons.workspace_premium_rounded,
              color: Tokam.feuille,
              size: 40,
            ),
            const SizedBox(width: 16),
            Expanded(
              child: Text(
                l.accueilCycleTermine,
                style: theme.textTheme.titleMedium,
              ),
            ),
          ],
        ),
      );
    }

    final EntreeCatalogue? entree = etat.entree(prochain);
    final module = entree?.module;

    return Container(
      decoration: BoxDecoration(
        color: Tokam.indigo,
        borderRadius: BorderRadius.circular(Tokam.rayonCarte),
      ),
      padding: const EdgeInsets.all(20),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Wrap(
            spacing: 12,
            runSpacing: 8,
            crossAxisAlignment: WrapCrossAlignment.center,
            children: [
              Pastille(
                texte: l.accueilProchaineSeance,
                couleur: Tokam.safran,
                icone: Icons.event_rounded,
                plein: true,
              ),
              Text(
                l.module(codeModule(prochain)),
                style: theme.textTheme.labelLarge?.copyWith(
                  color: Tokam.safran,
                ),
              ),
            ],
          ),
          const SizedBox(height: 16),
          Text(
            entree?.titre ?? '',
            style: theme.textTheme.headlineMedium?.copyWith(
              color: Tokam.papier,
            ),
          ),
          const SizedBox(height: 12),
          if (module != null)
            Wrap(
              spacing: 16,
              runSpacing: 8,
              children: [
                _Info(
                  icone: Icons.schedule_rounded,
                  texte: l.minutesCourt(module.dureeTotaleMinutes),
                ),
                _Info(
                  icone: Icons.format_list_numbered_rounded,
                  texte: l.coursSequences(module.sequences.length),
                ),
                _Info(icone: Icons.wifi_off_rounded, texte: l.horsLigne),
              ],
            )
          else
            Text(
              l.accueilModuleIndisponible,
              style: theme.textTheme.bodyMedium?.copyWith(color: Tokam.papier),
            ),
          const SizedBox(height: 20),
          GrosBouton(
            libelle: l.accueilCommencer,
            icone: Icons.play_arrow_rounded,
            couleur: Tokam.safran,
            couleurTexte: Tokam.encre,
            onPressed: module == null
                ? null
                : () => lancerSeance(context, module: module),
          ),
          const SizedBox(height: 12),
          OutlinedButton.icon(
            onPressed: module == null
                ? null
                : () => Navigator.of(context).push(
                    MaterialPageRoute<void>(
                      builder: (_) => EcranPreparer(module: module),
                    ),
                  ),
            icon: const Icon(Icons.checklist_rounded),
            label: Text(l.accueilPreparer),
            style: OutlinedButton.styleFrom(
              minimumSize: const Size.fromHeight(Tokam.cibleTactile),
              foregroundColor: Tokam.papier,
              side: const BorderSide(color: Tokam.papier, width: 2),
            ),
          ),
        ],
      ),
    );
  }
}

class _Info extends StatelessWidget {
  const _Info({required this.icone, required this.texte});

  final IconData icone;
  final String texte;

  @override
  Widget build(BuildContext context) {
    return Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        Icon(icone, size: 22, color: Tokam.safran),
        const SizedBox(width: 6),
        Text(
          texte,
          style: Theme.of(
            context,
          ).textTheme.bodyMedium?.copyWith(color: Tokam.papier),
        ),
      ],
    );
  }
}

class _CarteProgression extends StatelessWidget {
  const _CarteProgression();

  @override
  Widget build(BuildContext context) {
    final l = AppLocalizations.of(context);
    final etat = FournisseurEtat.de(context);
    final ind = etat.indicateurs;
    if (ind == null) return const SizedBox.shrink();
    return Carte(
      onTap: () => Coquille.allerA(context, Coquille.suivi),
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
          const SizedBox(height: 12),
          Text(
            l.accueilProgression(ind.modulesTermines, ind.cycle.length),
            style: Theme.of(context).textTheme.bodyMedium,
          ),
          const SizedBox(height: 8),
          BarreProgression(valeur: ind.tauxCompletion),
        ],
      ),
    );
  }
}

/// Outgoing queue at a glance: "3 séances en attente d'envoi".
class _CarteEnvoi extends StatelessWidget {
  const _CarteEnvoi();

  @override
  Widget build(BuildContext context) {
    final l = AppLocalizations.of(context);
    final etat = FournisseurEtat.de(context);
    final attente = etat.enAttente > 0;
    return Carte(
      couleur: attente ? Tokam.safranPale : Tokam.feuillePale,
      onTap: () => Coquille.allerA(context, Coquille.envoi),
      child: Row(
        children: [
          Icon(
            attente ? Icons.cloud_upload_rounded : Icons.cloud_done_rounded,
            size: 36,
            color: attente ? Tokam.encre : Tokam.feuille,
          ),
          const SizedBox(width: 16),
          Expanded(
            child: Text(
              attente ? l.syncEnAttente(etat.enAttente) : l.syncAJour,
              style: Theme.of(context).textTheme.titleMedium,
            ),
          ),
          const Icon(Icons.chevron_right_rounded, size: 30),
        ],
      ),
    );
  }
}

class _SansGroupe extends StatelessWidget {
  const _SansGroupe();

  @override
  Widget build(BuildContext context) {
    final l = AppLocalizations.of(context);
    final etat = FournisseurEtat.de(context);
    final theme = Theme.of(context);
    return ListView(
      padding: const EdgeInsets.all(20),
      children: [
        const SizedBox(height: 16),
        const Center(child: LogoTokam(hauteur: 110)),
        const SizedBox(height: 24),
        Text(
          l.accueilAucunGroupe,
          textAlign: TextAlign.center,
          style: theme.textTheme.headlineMedium,
        ),
        const SizedBox(height: 12),
        Text(
          l.accueilAucunGroupeAide,
          textAlign: TextAlign.center,
          style: theme.textTheme.bodyLarge,
        ),
        const SizedBox(height: 32),
        GrosBouton(
          libelle: l.accueilCreerGroupe,
          icone: Icons.group_add_rounded,
          onPressed: () => Navigator.of(
            context,
          ).push(MaterialPageRoute<void>(builder: (_) => const EcranGroupe())),
        ),
        const SizedBox(height: 32),
        Carte(
          couleur: Tokam.safranPale,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              TitreSection(
                texte: l.reglagesDemo,
                icone: Icons.science_rounded,
                couleur: Tokam.encre,
              ),
              Text(l.accueilDemoExplication, style: theme.textTheme.bodyMedium),
              const SizedBox(height: 16),
              BoutonSecondaire(
                libelle: l.accueilInstallerDemo,
                icone: Icons.download_for_offline_rounded,
                couleur: Tokam.encre,
                onPressed: etat.installerDemonstration,
              ),
            ],
          ),
        ),
      ],
    );
  }
}
