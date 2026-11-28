import 'package:flutter/material.dart';

import '../../domain/indicateurs.dart';
import '../../l10n/app_localizations.dart';
import '../composants.dart';
import '../frise.dart';
import '../libelles.dart';
import '../theme_tokam.dart';

/// One parent's follow-up: sessions attended, modules followed. A number, a
/// language, a child age bracket — nothing else exists to show.
class EcranParent extends StatelessWidget {
  const EcranParent({
    required this.numero,
    required this.suivi,
    required this.cycle,
    super.key,
  });

  final int numero;
  final SuiviParent suivi;
  final List<num> cycle;

  @override
  Widget build(BuildContext context) {
    final l = AppLocalizations.of(context);
    final theme = Theme.of(context);
    final parent = suivi.parent;

    return Scaffold(
      appBar: AppBar(title: Text(l.parentN(numero))),
      body: SafeArea(
        child: ListView(
          padding: const EdgeInsets.fromLTRB(20, 0, 20, 32),
          children: [
            Row(
              children: [
                CircleAvatar(
                  radius: 36,
                  backgroundColor: Tokam.indigoPale,
                  child: Text('$numero', style: theme.textTheme.headlineMedium),
                ),
                const SizedBox(width: 16),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        l.parentN(numero),
                        style: theme.textTheme.titleLarge,
                      ),
                      if (parent.trancheAgeEnfant != null)
                        Text(
                          l.parentDetails(
                            l.langueCode(parent.langue ?? 'fr'),
                            parent.trancheAgeEnfant!,
                          ),
                          style: theme.textTheme.bodySmall,
                        ),
                    ],
                  ),
                ),
              ],
            ),
            const SizedBox(height: 20),
            Row(
              children: [
                Expanded(
                  child: Indicateur(
                    valeur: '${suivi.seancesSuivies}/${suivi.seancesTenues}',
                    libelle: l.parentSeancesSuivies,
                    icone: Icons.event_available_rounded,
                    couleur: Tokam.feuille,
                  ),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: Indicateur(
                    valeur: l.kpiPourcent(pourcent(suivi.tauxPresence)),
                    libelle: l.parentPresence,
                    icone: Icons.how_to_reg_rounded,
                    progression: suivi.tauxPresence,
                  ),
                ),
              ],
            ),
            const SizedBox(height: 16),
            Carte(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  TitreSection(
                    texte: l.parentModulesSuivis,
                    icone: Icons.timeline_rounded,
                    couleur: Tokam.feuille,
                  ),
                  FriseCycle(
                    cycle: cycle,
                    etats: const {},
                    suivisParLeParent: suivi.modulesSuivis,
                  ),
                  if (suivi.certifie) ...[
                    const SizedBox(height: 16),
                    Pastille(
                      texte: l.parentCertifie,
                      couleur: Tokam.safran,
                      icone: Icons.workspace_premium_rounded,
                      plein: true,
                    ),
                  ],
                ],
              ),
            ),
            const SizedBox(height: 16),
            Carte(
              couleur: Tokam.indigoPale,
              child: Row(
                children: [
                  const Icon(Icons.lock_rounded, color: Tokam.indigo, size: 30),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Text(
                      l.parentConfidentialite,
                      style: theme.textTheme.bodyMedium,
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}
