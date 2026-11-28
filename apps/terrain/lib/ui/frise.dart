import 'package:flutter/material.dart';

import '../domain/indicateurs.dart';
import '../domain/module.dart';
import '../l10n/app_localizations.dart';
import 'libelles.dart';
import 'theme_tokam.dart';

/// Cycle timeline, module 1 to the closing module: green when finished,
/// saffron when in progress, the next one ringed in indigo.
class FriseCycle extends StatelessWidget {
  const FriseCycle({
    required this.cycle,
    required this.etats,
    this.prochain,
    this.suivisParLeParent,
    this.onModule,
    super.key,
  });

  final List<num> cycle;
  final Map<num, EtatModule> etats;
  final num? prochain;

  /// When set, the timeline shows one parent's attendance instead of the
  /// group's state: a module the parent attended is green, else empty.
  final Set<num>? suivisParLeParent;
  final ValueChanged<num>? onModule;

  @override
  Widget build(BuildContext context) {
    final l = AppLocalizations.of(context);
    return Row(
      children: [
        for (var i = 0; i < cycle.length; i++) ...[
          Expanded(
            child: _Pastille(
              numero: cycle[i],
              etat: suivisParLeParent == null
                  ? etats[cycle[i]] ?? EtatModule.nonCommence
                  : (suivisParLeParent!.contains(cycle[i])
                        ? EtatModule.termine
                        : EtatModule.nonCommence),
              prochain: cycle[i] == prochain,
              semantique:
                  '${l.module(codeModule(cycle[i]))} : '
                  '${l.etat(etats[cycle[i]] ?? EtatModule.nonCommence)}',
              onTap: onModule == null ? null : () => onModule!(cycle[i]),
            ),
          ),
          if (i < cycle.length - 1) const SizedBox(width: 3),
        ],
      ],
    );
  }
}

class _Pastille extends StatelessWidget {
  const _Pastille({
    required this.numero,
    required this.etat,
    required this.prochain,
    required this.semantique,
    this.onTap,
  });

  final num numero;
  final EtatModule etat;
  final bool prochain;
  final String semantique;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    final (fond, texte) = switch (etat) {
      EtatModule.termine => (Tokam.feuille, Tokam.papier),
      EtatModule.enCours => (Tokam.safran, Tokam.encre),
      EtatModule.nonCommence => (Tokam.trame, Tokam.encre),
    };
    final code = codeModule(numero);
    return Semantics(
      label: semantique,
      button: onTap != null,
      child: GestureDetector(
        onTap: onTap,
        child: AnimatedContainer(
          duration: Tokam.animation,
          curve: Tokam.courbe,
          height: 44,
          decoration: BoxDecoration(
            color: fond,
            borderRadius: BorderRadius.circular(12),
            border: prochain
                ? Border.all(color: Tokam.indigo, width: Tokam.trait)
                : null,
          ),
          alignment: Alignment.center,
          child: code == 'Fin'
              ? Icon(Icons.flag_rounded, color: texte, size: 22)
              : FittedBox(
                  fit: BoxFit.scaleDown,
                  child: Padding(
                    padding: const EdgeInsets.symmetric(horizontal: 2),
                    child: Text(
                      code,
                      style: TextStyle(
                        fontSize: Tokam.texteSm,
                        fontWeight: FontWeight.w800,
                        color: texte,
                      ),
                    ),
                  ),
                ),
        ),
      ),
    );
  }
}

/// Legend of the three states, with their colours.
class LegendeFrise extends StatelessWidget {
  const LegendeFrise({super.key});

  @override
  Widget build(BuildContext context) {
    final l = AppLocalizations.of(context);
    Widget element(Color couleur, String texte) => Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        Container(
          width: 18,
          height: 18,
          decoration: BoxDecoration(
            color: couleur,
            borderRadius: BorderRadius.circular(5),
          ),
        ),
        const SizedBox(width: 6),
        Text(texte, style: Theme.of(context).textTheme.bodySmall),
      ],
    );
    return Wrap(
      spacing: 16,
      runSpacing: 6,
      children: [
        element(Tokam.feuille, l.etatTermine),
        element(Tokam.safran, l.etatEnCours),
        element(Tokam.trame, l.etatNonCommence),
      ],
    );
  }
}
