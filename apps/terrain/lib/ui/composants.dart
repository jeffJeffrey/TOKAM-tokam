import 'package:flutter/material.dart';

import '../domain/marqueurs.dart';
import '../l10n/app_localizations.dart';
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
    final l = AppLocalizations.of(context);
    return Semantics(
      label: l.contenuManquantSemantique,
      child: Container(
        padding: const EdgeInsets.all(16),
        decoration: BoxDecoration(
          color: Tokam.briquePale,
          border: Border.all(color: Tokam.brique, width: Tokam.trait),
          borderRadius: BorderRadius.circular(Tokam.rayon),
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                const Icon(
                  Icons.report_problem_rounded,
                  color: Tokam.brique,
                  size: 32,
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: Text(
                    l.contenuManquant,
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
/// the primary one is the wide filled button and the other is outlined.
class GrosBouton extends StatelessWidget {
  const GrosBouton({
    required this.libelle,
    required this.icone,
    required this.onPressed,
    this.couleur,
    this.couleurTexte,
    super.key,
  });

  final String libelle;
  final IconData icone;
  final VoidCallback? onPressed;
  final Color? couleur;
  final Color? couleurTexte;

  @override
  Widget build(BuildContext context) {
    return FilledButton.icon(
      onPressed: onPressed,
      icon: Icon(icone, size: 32),
      label: Text(libelle, textAlign: TextAlign.center),
      style: FilledButton.styleFrom(
        backgroundColor: couleur,
        foregroundColor: couleurTexte,
        minimumSize: const Size.fromHeight(Tokam.cibleTactile + 8),
      ),
    );
  }
}

/// Secondary action, outlined, full width.
class BoutonSecondaire extends StatelessWidget {
  const BoutonSecondaire({
    required this.libelle,
    required this.icone,
    required this.onPressed,
    this.couleur = Tokam.indigo,
    super.key,
  });

  final String libelle;
  final IconData icone;
  final VoidCallback? onPressed;
  final Color couleur;

  @override
  Widget build(BuildContext context) {
    return OutlinedButton.icon(
      onPressed: onPressed,
      icon: Icon(icone, size: 28),
      label: Text(libelle, textAlign: TextAlign.center),
      style: OutlinedButton.styleFrom(
        minimumSize: const Size.fromHeight(Tokam.cibleTactile),
        foregroundColor: couleur,
        side: BorderSide(color: couleur, width: Tokam.trait),
      ),
    );
  }
}

/// White card with the brand's soft outline.
class Carte extends StatelessWidget {
  const Carte({
    required this.child,
    this.padding = const EdgeInsets.all(20),
    this.couleur,
    this.onTap,
    super.key,
  });

  final Widget child;
  final EdgeInsetsGeometry padding;
  final Color? couleur;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    return Card(
      color: couleur,
      clipBehavior: Clip.antiAlias,
      child: InkWell(
        onTap: onTap,
        child: Padding(padding: padding, child: child),
      ),
    );
  }
}

/// Section title with its icon — every label is doubled by a picture.
class TitreSection extends StatelessWidget {
  const TitreSection({
    required this.texte,
    required this.icone,
    this.couleur = Tokam.indigo,
    super.key,
  });

  final String texte;
  final IconData icone;
  final Color couleur;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.only(top: 8, bottom: 12),
      child: Row(
        children: [
          Container(
            width: 44,
            height: 44,
            decoration: BoxDecoration(
              color: couleur.withValues(alpha: 0.12),
              borderRadius: BorderRadius.circular(14),
            ),
            child: Icon(icone, color: couleur, size: 26),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Text(texte, style: Theme.of(context).textTheme.titleLarge),
          ),
        ],
      ),
    );
  }
}

/// Small coloured label: state, type, language.
class Pastille extends StatelessWidget {
  const Pastille({
    required this.texte,
    required this.couleur,
    this.icone,
    this.plein = false,
    super.key,
  });

  final String texte;
  final Color couleur;
  final IconData? icone;
  final bool plein;

  @override
  Widget build(BuildContext context) {
    final avant = plein ? Tokam.papier : couleur;
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
      decoration: BoxDecoration(
        color: plein ? couleur : couleur.withValues(alpha: 0.12),
        borderRadius: BorderRadius.circular(999),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          if (icone != null) ...[
            Icon(icone, size: 22, color: avant),
            const SizedBox(width: 6),
          ],
          Flexible(
            child: Text(
              texte,
              maxLines: 2,
              overflow: TextOverflow.ellipsis,
              style: Theme.of(context).textTheme.labelMedium?.copyWith(
                color: plein ? avant : Tokam.encre,
              ),
            ),
          ),
        ],
      ),
    );
  }
}

/// "Données de démonstration" ribbon, on every screen that shows demo records.
class BandeauDemonstration extends StatelessWidget {
  const BandeauDemonstration({super.key});

  @override
  Widget build(BuildContext context) {
    return Semantics(
      container: true,
      child: Container(
        width: double.infinity,
        padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
        color: Tokam.safran,
        child: Row(
          children: [
            const Icon(Icons.science_rounded, color: Tokam.encre, size: 24),
            const SizedBox(width: 8),
            Expanded(
              child: Text(
                AppLocalizations.of(context).demoBandeau,
                style: Theme.of(
                  context,
                ).textTheme.labelMedium?.copyWith(color: Tokam.encre),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

/// Large figure with its label, for the dashboard.
class Indicateur extends StatelessWidget {
  const Indicateur({
    required this.valeur,
    required this.libelle,
    required this.icone,
    this.couleur = Tokam.indigo,
    this.progression,
    super.key,
  });

  final String valeur;
  final String libelle;
  final IconData icone;
  final Color couleur;

  /// Optional 0-1 gauge under the figure.
  final double? progression;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    return Carte(
      padding: const EdgeInsets.all(16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Icon(icone, color: couleur, size: 30),
          const SizedBox(height: 8),
          TweenAnimationBuilder<double>(
            tween: Tween(begin: 0, end: 1),
            duration: const Duration(milliseconds: 500),
            curve: Tokam.courbe,
            builder: (context, t, _) => Opacity(
              opacity: t,
              child: Text(
                valeur,
                style: theme.textTheme.headlineMedium?.copyWith(color: couleur),
              ),
            ),
          ),
          const SizedBox(height: 2),
          Text(libelle, style: theme.textTheme.bodySmall, maxLines: 3),
          if (progression != null) ...[
            const SizedBox(height: 10),
            BarreProgression(valeur: progression!, couleur: couleur),
          ],
        ],
      ),
    );
  }
}

/// Animated rounded progress bar.
class BarreProgression extends StatelessWidget {
  const BarreProgression({
    required this.valeur,
    this.couleur = Tokam.feuille,
    this.hauteur = 10,
    super.key,
  });

  final double valeur;
  final Color couleur;
  final double hauteur;

  @override
  Widget build(BuildContext context) {
    return ClipRRect(
      borderRadius: BorderRadius.circular(hauteur),
      child: TweenAnimationBuilder<double>(
        tween: Tween(begin: 0, end: valeur.clamp(0, 1).toDouble()),
        duration: const Duration(milliseconds: 700),
        curve: Tokam.courbe,
        builder: (context, v, _) => LinearProgressIndicator(
          value: v,
          minHeight: hauteur,
          color: couleur,
          backgroundColor: Tokam.trame,
        ),
      ),
    );
  }
}
