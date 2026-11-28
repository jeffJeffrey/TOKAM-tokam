import 'package:flutter/material.dart';

import '../../app/etat_app.dart';
import '../../domain/langue.dart';
import '../../domain/marqueurs.dart';
import '../../domain/module.dart';
import '../../domain/moteur_session.dart';
import '../../l10n/app_localizations.dart';
import '../composants.dart';
import '../libelles.dart';
import '../session/parcours_seance.dart';
import '../theme_tokam.dart';

/// "Préparer ma séance": what to bring, what to read again, in which language.
/// A checklist the relay ticks the evening before; one action at the bottom.
class EcranPreparer extends StatefulWidget {
  const EcranPreparer({required this.module, super.key});

  final Module module;

  @override
  State<EcranPreparer> createState() => _EcranPreparerState();
}

class _EcranPreparerState extends State<EcranPreparer> {
  final Set<String> _coches = {};
  Langue? _langue;

  List<String> get _aApporter => [
    for (final m in widget.module.materiel)
      if (!estATranscrire(m)) m,
    for (final o in widget.module.outilsVisuels) o.description,
  ];

  @override
  Widget build(BuildContext context) {
    final l = AppLocalizations.of(context);
    final etat = FournisseurEtat.de(context);
    final theme = Theme.of(context);
    final module = widget.module;
    final langue =
        _langue ?? Langue.parCode(etat.groupe?.langue ?? 'fr') ?? Langue.fr;
    final sequences = sequencesOrdonnees(module);
    final total = _aApporter.length + sequences.length;

    return Scaffold(
      appBar: AppBar(title: Text(l.preparerTitre)),
      bottomNavigationBar: SafeArea(
        child: Padding(
          padding: const EdgeInsets.fromLTRB(20, 8, 20, 12),
          child: GrosBouton(
            libelle: l.accueilCommencer,
            icone: Icons.play_arrow_rounded,
            couleur: Tokam.safran,
            couleurTexte: Tokam.encre,
            onPressed: etat.groupe == null
                ? null
                : () => lancerSeance(context, module: module, langue: langue),
          ),
        ),
      ),
      body: ListView(
        padding: const EdgeInsets.fromLTRB(20, 0, 20, 24),
        children: [
          Text(l.module(module.code), style: theme.textTheme.bodySmall),
          Text(module.titre, style: theme.textTheme.headlineMedium),
          const SizedBox(height: 8),
          Text(l.preparerAide, style: theme.textTheme.bodyMedium),
          const SizedBox(height: 16),
          Text(
            l.preparerPret(_coches.length, total),
            style: theme.textTheme.titleMedium,
          ),
          const SizedBox(height: 8),
          BarreProgression(
            valeur: total == 0 ? 0 : _coches.length / total,
            couleur: Tokam.feuille,
          ),
          const SizedBox(height: 20),
          TitreSection(texte: l.preparerLangue, icone: Icons.translate_rounded),
          Wrap(
            spacing: 8,
            runSpacing: 8,
            children: [
              for (final option in const [Langue.fr, Langue.ybb, Langue.pcm])
                ChoiceChip(
                  label: Text(l.langue(option)),
                  selected: option == langue,
                  onSelected: (_) => setState(() => _langue = option),
                  labelStyle: theme.textTheme.labelMedium,
                  padding: const EdgeInsets.symmetric(
                    horizontal: 8,
                    vertical: 12,
                  ),
                  selectedColor: Tokam.safranPale,
                ),
            ],
          ),
          const SizedBox(height: 20),
          if (_aApporter.isNotEmpty) ...[
            TitreSection(
              texte: l.preparerApporter,
              icone: Icons.backpack_rounded,
              couleur: Tokam.safran,
            ),
            for (final (i, objet) in _aApporter.indexed)
              _Case(
                texte: objet,
                cochee: _coches.contains('m$i'),
                onChange: () => _basculer('m$i'),
              ),
            const SizedBox(height: 16),
          ],
          TitreSection(
            texte: l.preparerRelire,
            icone: Icons.auto_stories_rounded,
            couleur: Tokam.feuille,
          ),
          for (final s in sequences)
            _Case(
              texte: estATranscrire(s.titre) ? l.titreARelever : s.titre,
              detail: [
                if (minuteDeDebut(module, s.ordre) != null)
                  l.moduleADebut(minuteDeDebut(module, s.ordre)!),
                s.dureeMinutes == null
                    ? l.moduleDureeInconnue
                    : l.minutesCourt(s.dureeMinutes!),
              ].join(' · '),
              icone: iconeSequence(s.type),
              cochee: _coches.contains('s${s.ordre}'),
              onChange: () => _basculer('s${s.ordre}'),
            ),
        ],
      ),
    );
  }

  void _basculer(String cle) => setState(() {
    if (!_coches.remove(cle)) _coches.add(cle);
  });
}

class _Case extends StatelessWidget {
  const _Case({
    required this.texte,
    required this.cochee,
    required this.onChange,
    this.detail,
    this.icone,
  });

  final String texte;
  final String? detail;
  final IconData? icone;
  final bool cochee;
  final VoidCallback onChange;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    return Padding(
      padding: const EdgeInsets.only(bottom: 10),
      child: Material(
        color: cochee ? Tokam.feuillePale : Tokam.blanc,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(Tokam.rayon),
          side: BorderSide(
            color: cochee ? Tokam.feuille : Tokam.trame,
            width: 2,
          ),
        ),
        child: InkWell(
          borderRadius: BorderRadius.circular(Tokam.rayon),
          onTap: onChange,
          child: ConstrainedBox(
            constraints: const BoxConstraints(minHeight: Tokam.cibleTactile),
            child: Padding(
              padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
              child: Row(
                children: [
                  AnimatedSwitcher(
                    duration: Tokam.animation,
                    transitionBuilder: (enfant, a) =>
                        ScaleTransition(scale: a, child: enfant),
                    child: Icon(
                      cochee
                          ? Icons.check_circle_rounded
                          : (icone ?? Icons.radio_button_unchecked_rounded),
                      key: ValueKey(cochee),
                      color: cochee ? Tokam.feuille : Tokam.indigo,
                      size: 32,
                    ),
                  ),
                  const SizedBox(width: 14),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(texte, style: theme.textTheme.bodyMedium),
                        if (detail != null)
                          Text(detail!, style: theme.textTheme.bodySmall),
                      ],
                    ),
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }
}
