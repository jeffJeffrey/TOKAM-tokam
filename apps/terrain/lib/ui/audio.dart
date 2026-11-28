import 'dart:async';

import 'package:flutter/material.dart';

import '../data/lecteur_audio.dart';
import '../l10n/app_localizations.dart';
import 'theme_tokam.dart';

/// The listen button: always saffron, always the same shape, always the same
/// place in a card (docs/04). It plays a human recording from the APK, or says
/// plainly that the recording does not exist yet — never a synthetic voice.
class BoutonEcouter extends StatefulWidget {
  const BoutonEcouter({
    required this.segment,
    required this.libelle,
    this.lecteur,
    this.onJoue,
    super.key,
  });

  final String segment;
  final String libelle;
  final LecteurAudio? lecteur;
  final ValueChanged<String>? onJoue;

  @override
  State<BoutonEcouter> createState() => _BoutonEcouterState();
}

class _BoutonEcouterState extends State<BoutonEcouter> {
  LecteurAudio? _lecteur;
  bool _enLecture = false;
  bool _indisponible = false;
  StreamSubscription<void>? _abonnement;

  @override
  void dispose() {
    _abonnement?.cancel();
    if (widget.lecteur == null) _lecteur?.dispose();
    super.dispose();
  }

  Future<void> _basculer() async {
    final lecteur = _lecteur ??= widget.lecteur ?? LecteurAudio();
    if (_enLecture) {
      await lecteur.arreter();
      if (mounted) setState(() => _enLecture = false);
      return;
    }
    setState(() => _enLecture = true);
    bool joue;
    try {
      joue = await lecteur.jouerSegment(widget.segment);
    } catch (_) {
      joue = false;
    }
    if (!mounted) return;
    if (joue) {
      widget.onJoue?.call(widget.segment);
      try {
        _abonnement ??= lecteur.finDeLecture.listen((_) {
          if (mounted && _enLecture) {
            setState(() => _enLecture = false);
          }
        });
      } catch (_) {
        // No audio backend (tests): the button simply stays in "stop" mode.
      }
    }
    setState(() {
      _indisponible = !joue;
      if (!joue) _enLecture = false;
    });
  }

  @override
  Widget build(BuildContext context) {
    final l = AppLocalizations.of(context);
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        FilledButton.icon(
          onPressed: _basculer,
          style: FilledButton.styleFrom(
            backgroundColor: Tokam.safran,
            foregroundColor: Tokam.encre,
            minimumSize: const Size.fromHeight(Tokam.cibleTactile),
          ),
          icon: AnimatedSwitcher(
            duration: Tokam.animation,
            child: Icon(
              _enLecture ? Icons.stop_rounded : Icons.volume_up_rounded,
              key: ValueKey(_enLecture),
              size: 32,
            ),
          ),
          label: Text(_enLecture ? l.arreter : widget.libelle),
        ),
        if (_indisponible) ...[
          const SizedBox(height: 8),
          Text(
            l.audioIndisponible,
            style: Theme.of(
              context,
            ).textTheme.bodyMedium?.copyWith(color: Tokam.brique),
          ),
        ],
      ],
    );
  }
}
