import 'package:flutter/material.dart';

import '../../data/lecteur_audio.dart';
import '../../domain/langue.dart';
import '../../domain/marqueurs.dart';
import '../../domain/module.dart';
import '../composants.dart';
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
    setState(() {
      _ordreDuMessageAudio = widget.vueModele.ordreCourant;
      _messageAudio = joue
          ? null
          : "Enregistrement pas encore disponible dans cette langue.";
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
        final vm = widget.vueModele;
        final sequence = vm.sequenceCourante;
        final segment = sequence.segmentPourLangue(widget.langue);
        // Le message audio ne vaut que pour la sequence ou il a ete declenche.
        final messageAudio = _ordreDuMessageAudio == vm.ordreCourant
            ? _messageAudio
            : null;

        return Scaffold(
          appBar: AppBar(
            title: Text(
              'Sequence ${sequence.ordre} sur ${vm.nombreDeSequences}',
            ),
            bottom: PreferredSize(
              preferredSize: const Size.fromHeight(6),
              child: LinearProgressIndicator(
                value: vm.avancement,
                minHeight: 6,
                backgroundColor: Tokam.trame,
                color: Tokam.safran,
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
                        ? 'Titre a relever dans le guide'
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
                      libelle: 'Ecouter en ${widget.langue.libelle}',
                      icone: Icons.volume_up,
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

    return Semantics(
      label: restant == null
          ? 'Temps ecoule ${ecoule.inMinutes} minutes'
          : 'Temps restant ${restant!.inMinutes} minutes',
      child: Row(
        children: [
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  restant == null
                      ? 'Temps ecoule (duree a relever dans le guide)'
                      : enDepassement
                      ? 'Temps depasse'
                      : 'Temps restant',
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
            child: OutlinedButton(
              onPressed: onBasculer,
              style: OutlinedButton.styleFrom(padding: EdgeInsets.zero),
              child: Icon(enMarche ? Icons.pause : Icons.play_arrow, size: 36),
            ),
          ),
        ],
      ),
    );
  }
}

class _EtiquetteType extends StatelessWidget {
  const _EtiquetteType({required this.sequence});

  final Sequence sequence;

  @override
  Widget build(BuildContext context) {
    return Wrap(
      spacing: 12,
      runSpacing: 8,
      children: [
        _Puce(texte: sequence.type.libelle, couleur: Tokam.indigo),
        _Puce(texte: sequence.responsable.libelle, couleur: Tokam.feuille),
      ],
    );
  }
}

class _Puce extends StatelessWidget {
  const _Puce({required this.texte, required this.couleur});

  final String texte;
  final Color couleur;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
      decoration: BoxDecoration(
        color: couleur.withValues(alpha: 0.12),
        borderRadius: BorderRadius.circular(Tokam.rayon),
      ),
      child: Text(
        texte,
        style: Theme.of(context).textTheme.bodyMedium?.copyWith(
          color: couleur,
          fontWeight: FontWeight.w700,
        ),
      ),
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
            'Image de la boite a images pas encore dans le pack : ${image.chemin}',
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
    return Column(
      children: [
        GrosBouton(
          libelle: vueModele.estDerniere
              ? 'Terminer la session'
              : 'Sequence suivante',
          icone: vueModele.estDerniere
              ? Icons.check_circle
              : Icons.arrow_forward,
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
                icon: const Icon(Icons.arrow_back),
                label: const Text('Precedente'),
              ),
            ),
            const SizedBox(width: 12),
            Expanded(
              child: OutlinedButton.icon(
                onPressed: vueModele.passer,
                icon: const Icon(Icons.skip_next),
                label: const Text('Passer'),
              ),
            ),
          ],
        ),
      ],
    );
  }
}
