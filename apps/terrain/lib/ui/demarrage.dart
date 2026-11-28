import 'dart:async';

import 'package:flutter/material.dart';

import '../app/etat_app.dart';
import '../l10n/app_localizations.dart';
import 'logo_tokam.dart';
import 'theme_tokam.dart';

/// Startup screen: the mark, the motto, while the local base and the bundled
/// modules are opened. Never waits on a network.
class Demarrage extends StatefulWidget {
  const Demarrage({required this.etat, required this.ensuite, super.key});

  final EtatApp etat;
  final WidgetBuilder ensuite;

  @override
  State<Demarrage> createState() => _DemarrageState();
}

class _DemarrageState extends State<Demarrage>
    with SingleTickerProviderStateMixin {
  late final AnimationController _anim = AnimationController(
    vsync: this,
    duration: const Duration(milliseconds: 900),
  )..forward();
  Object? _erreur;

  @override
  void initState() {
    super.initState();
    unawaited(_charger());
  }

  Future<void> _charger() async {
    try {
      await Future.wait([
        widget.etat.demarrer(),
        Future<void>.delayed(const Duration(milliseconds: 1100)),
      ]);
    } catch (erreur) {
      if (mounted) setState(() => _erreur = erreur);
      return;
    }
    if (!mounted) return;
    await Navigator.of(context).pushReplacement(
      PageRouteBuilder<void>(
        transitionDuration: const Duration(milliseconds: 450),
        pageBuilder: (context, _, _) => widget.ensuite(context),
        transitionsBuilder: (context, animation, _, enfant) =>
            FadeTransition(opacity: animation, child: enfant),
      ),
    );
  }

  @override
  void dispose() {
    _anim.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final l = AppLocalizations.of(context);
    final echelle = CurvedAnimation(parent: _anim, curve: Curves.easeOutBack);
    final fondu = CurvedAnimation(
      parent: _anim,
      curve: const Interval(0.35, 1, curve: Curves.easeOut),
    );
    return Scaffold(
      backgroundColor: Tokam.indigo,
      body: SafeArea(
        child: Center(
          child: Padding(
            padding: const EdgeInsets.all(32),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                ScaleTransition(
                  scale: Tween(begin: 0.6, end: 1.0).animate(echelle),
                  child: const LogoTokam(hauteur: 120, surFonce: true),
                ),
                const SizedBox(height: 28),
                FadeTransition(
                  opacity: fondu,
                  child: Column(
                    children: [
                      Text(
                        'TOKAM',
                        style: Theme.of(context).textTheme.displayLarge
                            ?.copyWith(color: Tokam.papier, letterSpacing: 4),
                      ),
                      const SizedBox(height: 8),
                      Text(
                        l.splashDevise,
                        style: Theme.of(
                          context,
                        ).textTheme.titleLarge?.copyWith(color: Tokam.safran),
                      ),
                      const SizedBox(height: 24),
                      Text(
                        _erreur?.toString() ?? l.splashSousTitre,
                        textAlign: TextAlign.center,
                        style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                          color: Tokam.papier.withValues(alpha: 0.85),
                        ),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
