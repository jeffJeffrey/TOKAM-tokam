import 'dart:async';

import 'package:flutter/material.dart';

import '../../app/etat_app.dart';
import '../coquille.dart';
import 'ecran_connexion.dart';
import 'ecran_pin.dart';

/// Chooses the home screen from the relay's access: sign-in, PIN creation, or
/// the app itself. The PIN lock is drawn above every route by [Verrou].
class Portail extends StatelessWidget {
  const Portail({super.key});

  @override
  Widget build(BuildContext context) {
    final etat = FournisseurEtat.de(context);
    final Widget ecran = switch (etat.acces) {
      Acces.deconnecte => const EcranConnexion(key: ValueKey('connexion')),
      Acces.pinACreer => const EcranPin(
        creation: true,
        key: ValueKey('pin-creation'),
      ),
      // Locked: the app stays underneath, exactly where the relay left it.
      Acces.verrouille || Acces.ouvert => const Coquille(key: ValueKey('app')),
    };
    return AnimatedSwitcher(
      duration: const Duration(milliseconds: 250),
      child: ecran,
    );
  }
}

/// Above the whole navigator: watches activity and draws the PIN screen when
/// the app is locked. A phone left untouched for [inactivite] locks itself —
/// long enough for a session, where the phone lies on the mat between
/// sequences; leaving the app for two minutes also locks it (see [EtatApp]).
class Verrou extends StatefulWidget {
  const Verrou({required this.child, super.key});

  final Widget? child;

  static const Duration inactivite = Duration(minutes: 30);

  @override
  State<Verrou> createState() => _VerrouState();
}

class _VerrouState extends State<Verrou> {
  Timer? _veille;

  void _activite([PointerDownEvent? _]) {
    _veille?.cancel();
    _veille = Timer(Verrou.inactivite, () {
      if (mounted) unawaited(FournisseurEtat.lire(context).verrouiller());
    });
  }

  @override
  void dispose() {
    _veille?.cancel();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final etat = FournisseurEtat.de(context);
    final verrouille = etat.pret && etat.acces == Acces.verrouille;
    if (etat.acces == Acces.ouvert) {
      if (_veille == null) _activite();
    } else {
      _veille?.cancel();
      _veille = null;
    }
    return Listener(
      behavior: HitTestBehavior.translucent,
      onPointerDown: _activite,
      child: Stack(
        fit: StackFit.expand,
        children: [
          ?widget.child,
          if (verrouille)
            const EcranPin(creation: false, key: ValueKey('verrou')),
        ],
      ),
    );
  }
}
