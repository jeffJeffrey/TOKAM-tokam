import 'package:flutter/material.dart';

import '../../app/etat_app.dart';
import '../../data/index_voix.dart';
import '../../domain/indicateurs.dart';
import '../../domain/langue.dart';
import '../../domain/marqueurs.dart';
import '../../domain/module.dart';
import '../../domain/moteur_session.dart';
import '../../l10n/app_localizations.dart';
import '../audio.dart';
import '../composants.dart';
import '../libelles.dart';
import '../theme_tokam.dart';
import 'ecran_preparer.dart';

/// One module of the guide, as the relay studies it: objectives, key messages,
/// the minute-by-minute plan, materials, homework, evaluation and the human
/// recordings. One action: prepare my session.
class EcranModule extends StatelessWidget {
  const EcranModule({required this.module, super.key});

  final Module module;

  @override
  Widget build(BuildContext context) {
    final l = AppLocalizations.of(context);
    final etat = FournisseurEtat.de(context);
    final theme = Theme.of(context);
    final etatModule =
        etat.indicateurs?.etats[module.numero] ?? EtatModule.nonCommence;

    return Scaffold(
      appBar: AppBar(title: Text(l.module(module.code))),
      bottomNavigationBar: SafeArea(
        child: Padding(
          padding: const EdgeInsets.fromLTRB(20, 8, 20, 12),
          child: GrosBouton(
            libelle: l.accueilPreparer,
            icone: Icons.checklist_rounded,
            onPressed: () => Navigator.of(context).push(
              MaterialPageRoute<void>(
                builder: (_) => EcranPreparer(module: module),
              ),
            ),
          ),
        ),
      ),
      body: ListView(
        padding: const EdgeInsets.fromLTRB(20, 0, 20, 24),
        children: [
          Text(module.titre, style: theme.textTheme.headlineMedium),
          const SizedBox(height: 12),
          Wrap(
            spacing: 8,
            runSpacing: 8,
            children: [
              Pastille(
                texte: '${l.moduleEtatGroupe} : ${l.etat(etatModule)}',
                couleur: etatModule == EtatModule.termine
                    ? Tokam.feuille
                    : Tokam.safran,
                icone: iconeEtat(etatModule),
              ),
              Pastille(
                texte: l.moduleDuree(module.dureeTotaleMinutes),
                couleur: Tokam.indigo,
                icone: Icons.schedule_rounded,
              ),
              if (module.pageDebut != null && module.pageFin != null)
                Pastille(
                  texte: l.modulePages(module.pageDebut!, module.pageFin!),
                  couleur: Tokam.indigo,
                  icone: Icons.menu_book_rounded,
                ),
            ],
          ),
          const SizedBox(height: 20),
          _Section(
            titre: l.moduleObjectifs,
            icone: Icons.flag_rounded,
            enfants: [for (final o in module.objectifs) _Puce(texte: o)],
          ),
          if (module.messagesCles.isNotEmpty)
            _Section(
              titre: l.moduleMessagesCles,
              icone: Icons.campaign_rounded,
              couleur: Tokam.feuille,
              enfants: [for (final m in module.messagesCles) _Puce(texte: m)],
            ),
          if (module.slogan != null)
            _Section(
              titre: l.moduleSlogan,
              icone: Icons.format_quote_rounded,
              couleur: Tokam.safran,
              enfants: [_Puce(texte: module.slogan!, accent: true)],
            ),
          _Section(
            titre: l.moduleDeroule,
            icone: Icons.timer_rounded,
            enfants: [
              for (final s in sequencesOrdonnees(module))
                _LigneDeroule(module: module, sequence: s),
            ],
          ),
          _Section(
            titre: l.moduleMateriel,
            icone: Icons.inventory_2_rounded,
            couleur: Tokam.safran,
            enfants: [
              if (module.materiel.isEmpty && module.outilsVisuels.isEmpty)
                Text(l.moduleAucunMateriel, style: theme.textTheme.bodySmall),
              for (final m in module.materiel) _Puce(texte: m),
              for (final o in module.outilsVisuels) _Puce(texte: o.description),
            ],
          ),
          _Section(
            titre: l.moduleDevoir,
            icone: Icons.home_work_rounded,
            couleur: Tokam.feuille,
            enfants: [_Puce(texte: module.devoirMaison)],
          ),
          if (module.questionsEvaluation.isNotEmpty)
            _Section(
              titre: l.moduleEvaluation,
              icone: Icons.fact_check_rounded,
              enfants: [
                for (final (i, q) in module.questionsEvaluation.indexed)
                  _Puce(texte: q.question, numero: i + 1),
              ],
            ),
          _SectionVoix(module: module),
          _Section(
            titre: l.moduleAudio,
            icone: Icons.graphic_eq_rounded,
            couleur: Tokam.safran,
            enfants: [
              if (module.languesAudio.isEmpty)
                Text(l.moduleAudioAucun, style: theme.textTheme.bodySmall)
              else
                Wrap(
                  spacing: 8,
                  runSpacing: 8,
                  children: [
                    for (final langue in Langue.values)
                      if (module.languesAudio.contains(langue))
                        Pastille(
                          texte: l.langue(langue),
                          couleur: Tokam.safran,
                          icone: Icons.volume_up_rounded,
                        ),
                  ],
                ),
            ],
          ),
        ],
      ),
    );
  }
}

class _Section extends StatelessWidget {
  const _Section({
    required this.titre,
    required this.icone,
    required this.enfants,
    this.couleur = Tokam.indigo,
  });

  final String titre;
  final IconData icone;
  final List<Widget> enfants;
  final Color couleur;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 16),
      child: Carte(
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            TitreSection(texte: titre, icone: icone, couleur: couleur),
            ...enfants,
          ],
        ),
      ),
    );
  }
}

/// A line of official text, or the "missing" banner when not transcribed.
class _Puce extends StatelessWidget {
  const _Puce({required this.texte, this.numero, this.accent = false});

  final String texte;
  final int? numero;
  final bool accent;

  @override
  Widget build(BuildContext context) {
    if (estATranscrire(texte)) {
      return Padding(
        padding: const EdgeInsets.only(bottom: 8),
        child: BandeauContenuManquant(valeur: texte),
      );
    }
    final theme = Theme.of(context);
    return Padding(
      padding: const EdgeInsets.only(bottom: 10),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          SizedBox(
            width: 28,
            child: numero == null
                ? const Padding(
                    padding: EdgeInsets.only(top: 9),
                    child: Icon(Icons.circle, size: 10, color: Tokam.safran),
                  )
                : Text('$numero.', style: theme.textTheme.titleMedium),
          ),
          Expanded(
            child: Text(
              texte,
              style: accent
                  ? theme.textTheme.titleMedium
                  : theme.textTheme.bodyMedium,
            ),
          ),
        ],
      ),
    );
  }
}

/// One row of the plan: start minute, type icon, title, duration, and the
/// facilitation script on demand.
class _LigneDeroule extends StatelessWidget {
  const _LigneDeroule({required this.module, required this.sequence});

  final Module module;
  final Sequence sequence;

  @override
  Widget build(BuildContext context) {
    final l = AppLocalizations.of(context);
    final theme = Theme.of(context);
    final debut = minuteDeDebut(module, sequence.ordre);
    final titre = estATranscrire(sequence.titre)
        ? l.titreARelever
        : sequence.titre;
    return Theme(
      data: theme.copyWith(dividerColor: Colors.transparent),
      child: ExpansionTile(
        tilePadding: EdgeInsets.zero,
        minTileHeight: Tokam.cibleTactile,
        leading: CircleAvatar(
          radius: 22,
          backgroundColor: Tokam.indigoPale,
          child: Icon(iconeSequence(sequence.type), color: Tokam.indigo),
        ),
        title: Text(titre, style: theme.textTheme.bodyMedium),
        subtitle: Text(
          [
            if (debut != null) l.moduleADebut(debut),
            sequence.dureeMinutes == null
                ? l.moduleDureeInconnue
                : l.minutesCourt(sequence.dureeMinutes!),
            l.typeSequence(sequence.type),
          ].join(' · '),
          style: theme.textTheme.bodySmall,
        ),
        childrenPadding: const EdgeInsets.only(bottom: 12),
        children: [
          if (estATranscrire(sequence.scriptAnimation))
            BandeauContenuManquant(valeur: sequence.scriptAnimation)
          else
            Text(sequence.scriptAnimation, style: theme.textTheme.bodyMedium),
        ],
      ),
    );
  }
}

/// Parents' questions answered by a native speaker, for this module.
class _SectionVoix extends StatelessWidget {
  const _SectionVoix({required this.module});

  final Module module;

  @override
  Widget build(BuildContext context) {
    final l = AppLocalizations.of(context);
    final langueUi = Localizations.localeOf(context).languageCode;
    return FutureBuilder<List<ClipVoix>>(
      future: const IndexVoix().charger(),
      builder: (context, instantane) {
        final clips = [
          for (final c in instantane.data ?? const <ClipVoix>[])
            if (c.module == module.numero) c,
        ];
        if (clips.isEmpty) return const SizedBox.shrink();
        return _Section(
          titre: l.moduleVoix,
          icone: Icons.record_voice_over_rounded,
          couleur: Tokam.safran,
          enfants: [
            Text(
              l.moduleVoixAide,
              style: Theme.of(context).textTheme.bodySmall,
            ),
            const SizedBox(height: 12),
            for (final clip in clips)
              _CarteClip(clip: clip, langueUi: langueUi),
          ],
        );
      },
    );
  }
}

class _CarteClip extends StatelessWidget {
  const _CarteClip({required this.clip, required this.langueUi});

  final ClipVoix clip;
  final String langueUi;

  @override
  Widget build(BuildContext context) {
    final l = AppLocalizations.of(context);
    return Padding(
      padding: const EdgeInsets.only(bottom: 16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Text(
            clip.titre(langueUi),
            style: Theme.of(context).textTheme.titleMedium,
          ),
          const SizedBox(height: 8),
          for (final langue in clip.langues)
            Padding(
              padding: const EdgeInsets.only(bottom: 8),
              child: BoutonEcouter(
                segment: clip.segment(langue),
                libelle: l.ecouterEn(l.langue(langue)),
              ),
            ),
        ],
      ),
    );
  }
}
