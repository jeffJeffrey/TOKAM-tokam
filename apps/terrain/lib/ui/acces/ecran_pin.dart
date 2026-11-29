import 'dart:async';

import 'package:flutter/material.dart';

import '../../app/etat_app.dart';
import '../../l10n/app_localizations.dart';
import '../logo_tokam.dart';
import '../theme_tokam.dart';

/// Secret code of a shared phone: created once after sign-in, asked again
/// after the app sat idle or in the background. Big keypad, no keyboard.
class EcranPin extends StatefulWidget {
  const EcranPin({required this.creation, super.key});

  final bool creation;

  static const int minimum = 4;
  static const int maximum = 6;

  /// Failed attempts before the keypad pauses (30 s, then longer).
  static const int essaisLibres = 5;

  @override
  State<EcranPin> createState() => _EcranPinState();
}

class _EcranPinState extends State<EcranPin> {
  String _saisie = '';
  String? _premier;
  String? _message;
  bool _erreur = false;
  int _attente = 0;
  Timer? _minuterie;

  @override
  void dispose() {
    _minuterie?.cancel();
    super.dispose();
  }

  void _taper(String chiffre) {
    if (_attente > 0 || _saisie.length >= EcranPin.maximum) return;
    setState(() {
      _saisie += chiffre;
      _message = null;
      _erreur = false;
    });
  }

  void _effacer() {
    if (_saisie.isEmpty) return;
    setState(() => _saisie = _saisie.substring(0, _saisie.length - 1));
  }

  Future<void> _valider() async {
    if (_saisie.length < EcranPin.minimum || _attente > 0) return;
    final l = AppLocalizations.of(context);
    final etat = FournisseurEtat.lire(context);
    if (widget.creation) {
      if (_premier == null) {
        setState(() {
          _premier = _saisie;
          _saisie = '';
        });
        return;
      }
      if (_premier != _saisie) {
        setState(() {
          _premier = null;
          _saisie = '';
          _message = l.pinDifferent;
          _erreur = true;
        });
        return;
      }
      await etat.definirPin(_saisie);
      return;
    }
    final ok = await etat.deverrouiller(_saisie);
    if (ok || !mounted) return;
    final echecs = await etat.reglages.echecsPin();
    if (!mounted) return;
    setState(() {
      _saisie = '';
      _erreur = true;
      _message = l.pinFaux;
    });
    if (echecs >= EcranPin.essaisLibres) {
      _bloquer(30 * (echecs - EcranPin.essaisLibres + 1));
    }
  }

  void _bloquer(int secondes) {
    final l = AppLocalizations.of(context);
    setState(() {
      _attente = secondes;
      _message = l.pinAttendre(secondes);
    });
    _minuterie?.cancel();
    _minuterie = Timer.periodic(const Duration(seconds: 1), (t) {
      if (!mounted) return t.cancel();
      setState(() {
        _attente--;
        _message = _attente > 0 ? l.pinAttendre(_attente) : null;
      });
      if (_attente <= 0) t.cancel();
    });
  }

  @override
  Widget build(BuildContext context) {
    final l = AppLocalizations.of(context);
    final theme = Theme.of(context);
    final etat = FournisseurEtat.de(context);
    final titre = widget.creation
        ? (_premier == null ? l.pinCreerTitre : l.pinConfirmerTitre)
        : l.pinTitre;
    final nom = etat.profil?.nom;

    return Scaffold(
      backgroundColor: Tokam.indigo,
      body: SafeArea(
        child: LayoutBuilder(
          builder: (context, contraintes) => SingleChildScrollView(
            child: ConstrainedBox(
              constraints: BoxConstraints(minHeight: contraintes.maxHeight),
              child: Padding(
                padding: const EdgeInsets.fromLTRB(24, 24, 24, 16),
                child: Column(
                  children: [
                    const LogoTokam(hauteur: 56, surFonce: true),
                    const SizedBox(height: 16),
                    if (!widget.creation && nom != null && nom.isNotEmpty)
                      Text(
                        l.pinBonjour(nom),
                        textAlign: TextAlign.center,
                        style: theme.textTheme.titleMedium?.copyWith(
                          color: Tokam.safran,
                        ),
                      ),
                    const SizedBox(height: 6),
                    Text(
                      titre,
                      textAlign: TextAlign.center,
                      style: theme.textTheme.headlineSmall?.copyWith(
                        color: Tokam.papier,
                      ),
                    ),
                    if (widget.creation) ...[
                      const SizedBox(height: 8),
                      Text(
                        l.pinCreerIntro,
                        textAlign: TextAlign.center,
                        style: theme.textTheme.bodyMedium?.copyWith(
                          color: Tokam.papier.withValues(alpha: 0.85),
                        ),
                      ),
                    ],
                    const SizedBox(height: 24),
                    _Points(n: _saisie.length, erreur: _erreur),
                    SizedBox(
                      height: 56,
                      child: Center(
                        child: _message == null
                            ? null
                            : Text(
                                _message!,
                                textAlign: TextAlign.center,
                                style: theme.textTheme.bodyLarge?.copyWith(
                                  color: Tokam.safran,
                                  fontWeight: FontWeight.w700,
                                ),
                              ),
                      ),
                    ),
                    _Clavier(
                      onChiffre: _taper,
                      onEffacer: _effacer,
                      onValider:
                          _saisie.length >= EcranPin.minimum && _attente == 0
                          ? _valider
                          : null,
                      libelleEffacer: l.pinEffacer,
                      libelleValider: l.pinValider,
                    ),
                    if (!widget.creation) ...[
                      const SizedBox(height: 12),
                      TextButton(
                        style: TextButton.styleFrom(
                          foregroundColor: Tokam.papier,
                          minimumSize: const Size.fromHeight(
                            Tokam.cibleTactile,
                          ),
                        ),
                        onPressed: etat.pinOublie,
                        child: Text(
                          l.pinOublie,
                          style: const TextStyle(fontSize: Tokam.texteSm),
                        ),
                      ),
                    ],
                  ],
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }
}

class _Points extends StatelessWidget {
  const _Points({required this.n, required this.erreur});

  final int n;
  final bool erreur;

  @override
  Widget build(BuildContext context) {
    return Semantics(
      label: '$n / ${EcranPin.maximum}',
      child: Row(
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          for (var i = 0; i < EcranPin.maximum; i++)
            AnimatedContainer(
              duration: const Duration(milliseconds: 150),
              margin: const EdgeInsets.symmetric(horizontal: 8),
              width: 18,
              height: 18,
              decoration: BoxDecoration(
                shape: BoxShape.circle,
                color: i < n
                    ? (erreur ? Tokam.brique : Tokam.safran)
                    : Colors.transparent,
                border: Border.all(
                  color: i < EcranPin.minimum
                      ? Tokam.papier
                      : Tokam.papier.withValues(alpha: 0.45),
                  width: 2,
                ),
              ),
            ),
        ],
      ),
    );
  }
}

class _Clavier extends StatelessWidget {
  const _Clavier({
    required this.onChiffre,
    required this.onEffacer,
    required this.onValider,
    required this.libelleEffacer,
    required this.libelleValider,
  });

  final ValueChanged<String> onChiffre;
  final VoidCallback onEffacer;
  final VoidCallback? onValider;
  final String libelleEffacer;
  final String libelleValider;

  @override
  Widget build(BuildContext context) {
    Widget touche(
      Widget enfant,
      VoidCallback? action, {
      String? libelle,
      Color? fond,
    }) {
      return Padding(
        padding: const EdgeInsets.all(6),
        child: Semantics(
          button: true,
          label: libelle,
          child: Material(
            color: fond ?? Tokam.papier.withValues(alpha: 0.10),
            shape: const CircleBorder(),
            child: InkWell(
              customBorder: const CircleBorder(),
              onTap: action,
              child: SizedBox(
                width: 76,
                height: 76,
                child: Center(child: enfant),
              ),
            ),
          ),
        ),
      );
    }

    Widget chiffre(String c) => touche(
      Text(
        c,
        style: const TextStyle(
          fontSize: 30,
          fontWeight: FontWeight.w700,
          color: Tokam.papier,
        ),
      ),
      () => onChiffre(c),
      libelle: c,
    );

    return Column(
      children: [
        for (final ligne in const [
          ['1', '2', '3'],
          ['4', '5', '6'],
          ['7', '8', '9'],
        ])
          Row(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [for (final c in ligne) chiffre(c)],
          ),
        Row(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            touche(
              const Icon(
                Icons.backspace_rounded,
                color: Tokam.papier,
                size: 30,
              ),
              onEffacer,
              libelle: libelleEffacer,
            ),
            chiffre('0'),
            touche(
              Icon(
                Icons.check_rounded,
                size: 36,
                color: onValider == null
                    ? Tokam.papier.withValues(alpha: 0.4)
                    : Tokam.encre,
              ),
              onValider,
              libelle: libelleValider,
              fond: onValider == null ? null : Tokam.safran,
            ),
          ],
        ),
      ],
    );
  }
}
