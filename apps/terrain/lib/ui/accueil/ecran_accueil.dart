import 'dart:async';

import 'package:flutter/material.dart';

import '../../domain/langue.dart';
import '../../domain/marqueurs.dart';
import '../../domain/module.dart';
import '../../domain/moteur_session.dart';
import '../../data/depot_session.dart';
import '../../data/jeu_de_demonstration.dart';
import '../composants.dart';
import '../logo_tokam.dart';
import '../presences/ecran_presences.dart';
import '../session/ecran_fin_session.dart';
import '../session/ecran_sequence.dart';
import '../session/vue_modele_session.dart';
import '../theme_tokam.dart';

/// Entry screen: the module about to be run, and one button to start it.
class EcranAccueil extends StatefulWidget {
  const EcranAccueil({required this.module, required this.depot, super.key});

  final Module module;
  final DepotSession depot;

  @override
  State<EcranAccueil> createState() => _EcranAccueilState();
}

class _EcranAccueilState extends State<EcranAccueil> {
  Langue _langue = Langue.fr;

  /// Prototype values. A real deployment identifies the facilitator at first
  /// launch and reads the cycle from the programme, not from a constant.
  static const String _facilitateurRef = 'facilitateur-demonstration';

  /// The cycle a certificate is judged against. Two modules for the demo so both
  /// outcomes are visible; a real deployment declares the twelve sessions.
  static const List<num> _cycleDeDemonstration = JeuDeDemonstration.cycle;

  bool _demonstrationInstallee = false;

  /// Full run of one session: attendance sheet, then the module minute by
  /// minute, then signature and certificates. The session id is derived from the
  /// module and the day, so reopening the same session on the same device
  /// continues it instead of creating a second one.
  Future<void> _demarrerLaSession() async {
    final maintenant = DateTime.now();
    final sessionId =
        'm${widget.module.numero}-${maintenant.toIso8601String().substring(0, 10)}';

    await widget.depot.ouvrirSession(
      id: sessionId,
      moduleNumero: widget.module.numero.toDouble(),
      facilitateurRef: _facilitateurRef,
      date: maintenant,
    );
    if (!mounted) return;

    final vueModele = VueModeleSession(module: widget.module);

    await Navigator.of(context).push(
      MaterialPageRoute<void>(
        builder: (contextePresences) => EcranPresences(
          depot: widget.depot,
          sessionId: sessionId,
          onTermine: () {
            Navigator.of(contextePresences).pushReplacement(
              MaterialPageRoute<void>(
                builder: (contexteSequence) => EcranSequence(
                  vueModele: vueModele,
                  langue: _langue,
                  onSessionTerminee: () {
                    Navigator.of(contexteSequence).pushReplacement(
                      MaterialPageRoute<void>(
                        builder: (_) => EcranFinSession(
                          vueModele: vueModele,
                          depot: widget.depot,
                          sessionId: sessionId,
                          modulesDuCycle: _cycleDeDemonstration,
                          facilitateurRef: _facilitateurRef,
                        ),
                      ),
                    );
                  },
                ),
              ),
            );
          },
        ),
      ),
    );

    vueModele.dispose();
  }

  /// Seeds the demonstration data set. Explicit, labelled, and never automatic:
  /// a device in the field must not invent attendance records.
  Future<void> _installerLaDemonstration() async {
    await JeuDeDemonstration(widget.depot).installer();
    if (!mounted) return;
    setState(() => _demonstrationInstallee = true);
    ScaffoldMessenger.of(context).showSnackBar(
      const SnackBar(
        content: Text(
          'Jeu de demonstration installe : 2 parents, dont un absent au module 7.',
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final module = widget.module;
    final minutage = verifierMinutage(module);

    return Scaffold(
      appBar: AppBar(
        title: Row(
          children: [
            const LogoTokam(hauteur: 34, monochrome: Tokam.papier),
            const SizedBox(width: 12),
            Text(
              'TOKAM Terrain',
              style: Theme.of(context).appBarTheme.titleTextStyle,
            ),
          ],
        ),
      ),
      body: SafeArea(
        child: SingleChildScrollView(
          padding: const EdgeInsets.all(20),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const Center(child: LogoTokam(hauteur: 96)),
              const SizedBox(height: 24),
              Text(
                'Module ${module.numero}',
                style: Theme.of(context).textTheme.bodyLarge,
              ),
              Text(
                module.titre,
                style: Theme.of(context).textTheme.displayLarge,
              ),
              const SizedBox(height: 20),
              _Ligne(
                icone: Icons.schedule,
                texte: '${module.dureeTotaleMinutes} minutes annoncees',
              ),
              _Ligne(
                icone: Icons.list_alt,
                texte: '${module.sequences.length} sequences',
              ),
              _Ligne(icone: Icons.wifi_off, texte: 'Fonctionne sans reseau'),
              const SizedBox(height: 20),
              if (!minutage.coherent)
                BandeauContenuManquant(
                  valeur:
                      '$marqueurTodo — le cumul des sequences fait '
                      '${minutage.cumulMinutes} min pour '
                      '${minutage.totalAnnonceMinutes} min annoncees. '
                      'Sequences sans duree officielle : '
                      '${minutage.sequencesSansDuree.join(', ')}. '
                      'Voir docs/EXTRACTION-GUIDE-MODULE-08.md.',
                ),
              const SizedBox(height: 24),
              Text(
                'Langue du groupe',
                style: Theme.of(context).textTheme.headlineMedium,
              ),
              const SizedBox(height: 12),
              _ChoixLangue(
                langue: _langue,
                onChange: (langue) => setState(() => _langue = langue),
              ),
              const SizedBox(height: 32),
              GrosBouton(
                libelle: 'Commencer la session',
                icone: Icons.play_arrow,
                onPressed: _demarrerLaSession,
              ),
              const SizedBox(height: 24),
              _BoutonDemonstration(
                installe: _demonstrationInstallee,
                onInstaller: _installerLaDemonstration,
              ),
            ],
          ),
        ),
      ),
    );
  }
}

/// Discreet, explicitly labelled: this is a demo affordance, not a feature.
class _BoutonDemonstration extends StatelessWidget {
  const _BoutonDemonstration({
    required this.installe,
    required this.onInstaller,
  });

  final bool installe;
  final Future<void> Function() onInstaller;

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          'Demonstration',
          style: Theme.of(
            context,
          ).textTheme.bodyMedium?.copyWith(fontWeight: FontWeight.w700),
        ),
        const SizedBox(height: 4),
        Text(
          'Cycle du pilote : modules 7 et 8. Le jeu de demonstration inscrit deux '
          'parents et tient une seance du module 7 ou le second etait absent — '
          'il ne recevra donc pas de certificat.',
          style: Theme.of(context).textTheme.bodyMedium,
        ),
        const SizedBox(height: 12),
        OutlinedButton.icon(
          onPressed: installe ? null : () => unawaited(onInstaller()),
          icon: const Icon(Icons.science, size: 28),
          label: Text(
            installe
                ? 'Jeu de demonstration installe'
                : 'Installer le jeu de demonstration',
          ),
        ),
      ],
    );
  }
}

class _Ligne extends StatelessWidget {
  const _Ligne({required this.icone, required this.texte});

  final IconData icone;
  final String texte;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 6),
      child: Row(
        children: [
          Icon(icone, size: 28, color: Tokam.indigo),
          const SizedBox(width: 12),
          Expanded(
            child: Text(texte, style: Theme.of(context).textTheme.bodyLarge),
          ),
        ],
      ),
    );
  }
}

/// Languages the group can be run in. Each option carries an icon and a full
/// label: no screen may require reading alone to be usable.
class _ChoixLangue extends StatelessWidget {
  const _ChoixLangue({required this.langue, required this.onChange});

  final Langue langue;
  final ValueChanged<Langue> onChange;

  static const List<Langue> _proposees = [Langue.fr, Langue.pcm, Langue.ybb];

  @override
  Widget build(BuildContext context) {
    return Column(
      children: [
        for (final option in _proposees)
          Padding(
            padding: const EdgeInsets.only(bottom: 12),
            child: SizedBox(
              height: Tokam.cibleTactile,
              child: OutlinedButton.icon(
                onPressed: () => onChange(option),
                icon: Icon(
                  option == langue
                      ? Icons.radio_button_checked
                      : Icons.radio_button_unchecked,
                  size: 32,
                ),
                label: Align(
                  alignment: Alignment.centerLeft,
                  child: Text(option.libelle),
                ),
                style: OutlinedButton.styleFrom(
                  backgroundColor: option == langue
                      ? Tokam.indigo.withValues(alpha: 0.08)
                      : null,
                ),
              ),
            ),
          ),
      ],
    );
  }
}
