import 'package:flutter/material.dart';

import '../domain/marqueurs.dart';
import 'theme_tokam.dart';

/// Banner shown wherever the official MINPROFF wording is still missing.
///
/// It deliberately does not look like facilitation text: a relay must be able to
/// tell at a glance that this is not something to read out to parents.
class BandeauContenuManquant extends StatelessWidget {
  const BandeauContenuManquant({required this.valeur, super.key});

  final String valeur;

  @override
  Widget build(BuildContext context) {
    return Semantics(
      label: 'Contenu officiel manquant. Ne pas lire aux parents.',
      child: Container(
        padding: const EdgeInsets.all(16),
        decoration: BoxDecoration(
          color: Tokam.brique.withValues(alpha: 0.08),
          border: Border.all(color: Tokam.brique, width: Tokam.trait),
          borderRadius: BorderRadius.circular(Tokam.rayon),
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                const Icon(Icons.report_problem, color: Tokam.brique, size: 32),
                const SizedBox(width: 12),
                Expanded(
                  child: Text(
                    'Texte officiel manquant — ne pas lire',
                    style: Theme.of(context).textTheme.bodyLarge?.copyWith(
                      fontWeight: FontWeight.w800,
                      color: Tokam.brique,
                    ),
                  ),
                ),
              ],
            ),
            const SizedBox(height: 12),
            Text(
              consigneDExtraction(valeur),
              style: Theme.of(context).textTheme.bodyMedium,
            ),
          ],
        ),
      ),
    );
  }
}

/// Large action button. One action per screen is the rule; when there are two,
/// the primary one is the wide filled button and the other is an outlined icon.
class GrosBouton extends StatelessWidget {
  const GrosBouton({
    required this.libelle,
    required this.icone,
    required this.onPressed,
    this.couleur,
    super.key,
  });

  final String libelle;
  final IconData icone;
  final VoidCallback? onPressed;
  final Color? couleur;

  @override
  Widget build(BuildContext context) {
    return FilledButton.icon(
      onPressed: onPressed,
      icon: Icon(icone, size: 32),
      label: Text(libelle),
      style: couleur == null
          ? null
          : FilledButton.styleFrom(
              backgroundColor: couleur,
              minimumSize: const Size.fromHeight(Tokam.cibleTactile),
            ),
    );
  }
}
