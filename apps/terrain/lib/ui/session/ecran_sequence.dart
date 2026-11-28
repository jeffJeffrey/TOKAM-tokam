import 'package:flutter/material.dart';

import '../../data/lecteur_audio.dart';
import '../../domain/langue.dart';
import '../../domain/marqueurs.dart';
import '../../domain/module.dart';
import '../../l10n/app_localizations.dart';
import '../composants.dart';
import '../libelles.dart';
import '../theme_tokam.dart';
import 'vue_modele_session.dart';

/// The screen a relay looks at while running a session: where they are, how long
/// is left, what to say, and the one button that plays the human recording.
class EcranSequence extends StatefulWidget {
  const EcranSequence({
    required this.vueModele,
    required this.langue,
    this.lecteur,
    this.onSessionTerminee,
    super.key,
  });

  final VueModeleSession vueModele;
  final Langue langue;
  final LecteurAudio? lecteur;

  /// Called when the facilitator closes the last sequence. When absent, the
  /// screen just pops — that is the path the widget tests exercise.
  final VoidCallback? onSessionTerminee;

  @override
  State<EcranSequence> createState() => _EcranSequenceState();
}

class _EcranSequenceState extends State<EcranSequence> {
  LecteurAudio? _lecteur;
  String? _messageAudio;

  /// Sequence the audio message belongs to. Without it, a "recording not
  /// available" notice from one sequence stays on screen over the next one and
  /// tells the facilitator something false about the sequence they are on.
  int? _ordreDuMessageAudio;

  @override
  void initState() {
    super.initState();
    _lecteur = widget.lecteur;
    widget.vueModele.demarrer();
  }

  @override
  void dispose() {
    widget.vueModele.suspendre();
    super.dispose();
  }

  Future<void> _ecouter(String identifiantSegment) async {
    // Building the player itself can fail on a device with no working audio
    // backend, so it sits inside the guard too: a session must never be
    // interrupted by an audio problem.
    bool joue;
    try {
      joue = await (_lecteur ??= LecteurAudio()).jouerSegment(
        identifiantSegment,
      );
    } catch (_) {
      joue = false;
    }
    if (!mounted) return;
    if (joue) widget.vueModele.noterAudioJoue(identifiantSegment);
    final l = AppLocalizations.of(context);
    setState(() {
      _ordreDuMessageAudio = widget.vueModele.ordreCourant;
      _messageAudio = joue ? null : l.audioIndisponible;
    });
  }

  String _formater(Duration duree) {
    final minutes = duree.inMinutes.toString().padLeft(2, '0');
    final secondes = (duree.inSeconds % 60).toString().padLeft(2, '0');
    return '$minutes:$secondes';
  }

  @override
  Widget build(BuildContext context) {
    return ListenableBuilder(
      listenable: widget.vueModele,
      builder: (context, _) {
        final l = AppLocalizations.of(context);
        final vm = widget.vueModele;
        final sequence = vm.sequenceCourante;
        final segment = sequence.segmentPourLangue(widget.langue);
        // Le message audio ne vaut que pour la sequence ou il a ete declenche.
        final messageAudio = _ordreDuMessageAudio == vm.ordreCourant
            ? _messageAudio
            : null;

        return Scaffold(
          appBar: AppBar(
            title: Text(l.sequenceNsurM(sequence.ordre, vm.nombreDeSequences)),
            bottom: PreferredSize(
              preferredSize: const Size.fromHeight(8),
              child: TweenAnimationBuilder<double>(
                tween: Tween(end: vm.avancement),
                duration: Tokam.animation,
                curve: Tokam.courbe,
                builder: (context, v, _) => LinearProgressIndicator(
                  value: v,
                  minHeight: 8,
                  backgroundColor: Tokam.trame,
                  color: Tokam.safran,
                ),
              ),
            ),
          ),
          body: SafeArea(
            child: SingleChildScrollView(
              padding: const EdgeInsets.all(20),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  _Minuteur(
                    ecoule: vm.ecoule,
                    restant: vm.restant,
                    enDepassement: vm.enDepassement,
                    enMarche: vm.enMarche,
                    formater: _formater,
                    onBasculer: () =>
                        vm.enMarche ? vm.suspendre() : vm.demarrer(),
                  ),
                  const SizedBox(height: 20),
                  _EtiquetteType(sequence: sequence),
                  const SizedBox(height: 12),
                  Text(
                    estATranscrire(sequence.titre)
                        ? l.titreARelever
                        : sequence.titre,
                    style: Theme.of(context).textTheme.headlineMedium,
                  ),
                  const SizedBox(height: 20),
                  if (sequence.image != null) ...[
                    _BoiteAImages(image: sequence.image!),
                    const SizedBox(height: 20),
                  ],
                  if (estATranscrire(sequence.scriptAnimation))
                    BandeauContenuManquant(valeur: sequence.scriptAnimation)
                  else
                    Text(
                      sequence.scriptAnimation,
                      style: Theme.of(context).textTheme.bodyLarge,
                    ),
                  const SizedBox(height: 24),
                  if (segment != null)
                    GrosBouton(
                      libelle: l.ecouterEn(l.langue(widget.langue)),
                      icone: Icons.volume_up_rounded,
                      couleurTexte: Tokam.encre,
                      couleur: Tokam.safran,
                      onPressed: () => _ecouter(segment),
                    ),
                  if (messageAudio != null) ...[
                    const SizedBox(height: 12),
                    Text(
                      messageAudio,
                      style: Theme.of(
                        context,
                      ).textTheme.bodyMedium?.copyWith(color: Tokam.brique),
                    ),
                  ],
                  const SizedBox(height: 32),
                  _Navigation(
                    vueModele: vm,
                    onSessionTerminee: widget.onSessionTerminee,
                  ),
                ],
              ),
            ),
          ),
        );
      },
    );
  }
}

class _Minuteur extends StatelessWidget {
  const _Minuteur({
    required this.ecoule,
    required this.restant,
    required this.enDepassement,
    required this.enMarche,
    required this.formater,
    required this.onBasculer,
  });

  final Duration ecoule;
  final Duration? restant;
  final bool enDepassement;
  final bool enMarche;
  final String Function(Duration) formater;
  final VoidCallback onBasculer;

  @override
  Widget build(BuildContext context) {
    // No prescribed duration transcribed yet: show a stopwatch, never a made-up
    // countdown target.
    final affiche = restant ?? ecoule;
    final couleur = enDepassement ? Tokam.brique : Tokam.indigo;

    final l = AppLocalizations.of(context);
    return Semantics(
      label: restant == null
          ? '${l.tempsEcouleSansDuree} ${formater(ecoule)}'
          : '${l.tempsRestant} ${formater(restant!)}',
      child: Container(
        padding: const EdgeInsets.all(16),
        decoration: BoxDecoration(
          color: enDepassement ? Tokam.briquePale : Tokam.indigoPale,
          borderRadius: BorderRadius.circular(Tokam.rayonCarte),
        ),
        child: Row(
          children: [
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    restant == null
                        ? l.tempsEcouleSansDuree
                        : enDepassement
                        ? l.tempsDepasse
                        : l.tempsRestant,
                    style: Theme.of(context).textTheme.bodyMedium,
                  ),
                  Text(
                    formater(affiche),
                    style: Theme.of(context).textTheme.displayLarge?.copyWith(
                      color: couleur,
                      fontFeatures: const [FontFeature.tabularFigures()],
                    ),
                  ),
                ],
              ),
            ),
            SizedBox(
              width: Tokam.cibleTactile,
              height: Tokam.cibleTactile,
              child: Tooltip(
                message: enMarche ? l.pause : l.reprendre,
                child: OutlinedButton(
                  onPressed: onBasculer,
                  style: OutlinedButton.styleFrom(
                    padding: EdgeInsets.zero,
                    backgroundColor: Tokam.blanc,
                  ),
                  child: Icon(
                    enMarche ? Icons.pause_rounded : Icons.play_arrow_rounded,
                    size: 36,
                  ),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _EtiquetteType extends StatelessWidget {
  const _EtiquetteType({required this.sequence});

  final Sequence sequence;

  @override
  Widget build(BuildContext context) {
    final l = AppLocalizations.of(context);
    return Wrap(
      spacing: 8,
      runSpacing: 8,
      children: [
        Pastille(
          texte: l.typeSequence(sequence.type),
          couleur: Tokam.indigo,
          icone: iconeSequence(sequence.type),
        ),
        Pastille(
          texte: l.responsable(sequence.responsable),
          couleur: Tokam.feuille,
          icone: Icons.person_rounded,
        ),
      ],
    );
  }
}

class _BoiteAImages extends StatelessWidget {
  const _BoiteAImages({required this.image});

  final SupportImage image;

  @override
  Widget build(BuildContext context) {
    return ClipRRect(
      borderRadius: BorderRadius.circular(Tokam.rayon),
      child: Image.asset(
        'assets/images/${image.chemin}',
        semanticLabel: image.description,
        fit: BoxFit.contain,
        errorBuilder: (context, _, _) => Container(
          padding: const EdgeInsets.all(24),
          color: Tokam.trame,
          child: Text(
            AppLocalizations.of(context).imageAbsente(image.chemin),
            style: Theme.of(context).textTheme.bodyMedium,
          ),
        ),
      ),
    );
  }
}

class _Navigation extends StatelessWidget {
  const _Navigation({required this.vueModele, this.onSessionTerminee});

  final VueModeleSession vueModele;
  final VoidCallback? onSessionTerminee;

  @override
  Widget build(BuildContext context) {
    final l = AppLocalizations.of(context);
    return Column(
      children: [
        GrosBouton(
          libelle: vueModele.estDerniere
              ? l.terminerSeance
              : l.sequenceSuivante,
          icone: vueModele.estDerniere
              ? Icons.check_circle_rounded
              : Icons.arrow_forward_rounded,
          couleur: vueModele.estDerniere ? Tokam.feuille : null,
          onPressed: () {
            if (vueModele.estDerniere) {
              vueModele.terminer();
              if (onSessionTerminee != null) {
                onSessionTerminee!();
              } else {
                Navigator.of(context).maybePop();
              }
            } else {
              vueModele.suivante();
            }
          },
        ),
        const SizedBox(height: 12),
        Row(
          children: [
            Expanded(
              child: OutlinedButton.icon(
                onPressed: vueModele.estPremiere ? null : vueModele.precedente,
                icon: const Icon(Icons.arrow_back_rounded),
                label: Text(l.precedente),
              ),
            ),
            const SizedBox(width: 12),
            Expanded(
              child: OutlinedButton.icon(
                onPressed: vueModele.passer,
                icon: const Icon(Icons.skip_next_rounded),
                label: Text(l.passer),
              ),
            ),
          ],
        ),
      ],
    );
  }
}
