import 'package:flutter/material.dart';

import '../../app/etat_app.dart';
import '../../domain/paquet_sync.dart';
import '../../l10n/app_localizations.dart';
import '../choix.dart';
import '../composants.dart';
import '../theme_tokam.dart';

/// Protection alert. The app never answers an alert by itself: it reminds the
/// relay to reach a person first, then records — without any detail — that a
/// human was alerted, so supervisors can follow up the response time.
class EcranAlerte extends StatefulWidget {
  const EcranAlerte({super.key});

  @override
  State<EcranAlerte> createState() => _EcranAlerteState();
}

class _EcranAlerteState extends State<EcranAlerte> {
  NiveauAlerte _niveau = NiveauAlerte.dangerImmediat;
  DestinataireAlerte _destinataire = DestinataireAlerte.centreSocial;
  bool _enregistree = false;

  Future<void> _enregistrer() async {
    final etat = FournisseurEtat.lire(context);
    await etat.depot.leverAlerte(
      id: nouvelUuid(),
      niveau: _niveau,
      transmiseA: _destinataire,
      commune: etat.groupe?.commune ?? await etat.reglages.commune(),
      groupeId: etat.groupe?.id,
    );
    await etat.rafraichir();
    if (mounted) setState(() => _enregistree = true);
  }

  @override
  Widget build(BuildContext context) {
    final l = AppLocalizations.of(context);
    final theme = Theme.of(context);

    return Scaffold(
      appBar: AppBar(title: Text(l.alerteTitre)),
      bottomNavigationBar: SafeArea(
        child: Padding(
          padding: const EdgeInsets.fromLTRB(20, 8, 20, 12),
          child: _enregistree
              ? GrosBouton(
                  libelle: l.finRetourAccueil,
                  icone: Icons.home_rounded,
                  onPressed: () => Navigator.of(context).maybePop(),
                )
              : GrosBouton(
                  libelle: l.alerteEnregistrer,
                  icone: Icons.shield_rounded,
                  couleur: Tokam.brique,
                  onPressed: _enregistrer,
                ),
        ),
      ),
      body: SafeArea(
        child: ListView(
          padding: const EdgeInsets.fromLTRB(20, 0, 20, 24),
          children: [
            Container(
              padding: const EdgeInsets.all(20),
              decoration: BoxDecoration(
                color: Tokam.briquePale,
                borderRadius: BorderRadius.circular(Tokam.rayonCarte),
                border: Border.all(color: Tokam.brique, width: Tokam.trait),
              ),
              child: Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Icon(
                    Icons.support_agent_rounded,
                    color: Tokam.brique,
                    size: 40,
                  ),
                  const SizedBox(width: 14),
                  Expanded(
                    child: Text(
                      l.alerteConsigne,
                      style: theme.textTheme.titleMedium,
                    ),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 24),
            if (_enregistree)
              Carte(
                couleur: Tokam.feuillePale,
                child: Row(
                  children: [
                    const Icon(
                      Icons.check_circle_rounded,
                      color: Tokam.feuille,
                      size: 40,
                    ),
                    const SizedBox(width: 14),
                    Expanded(
                      child: Text(
                        l.alerteEnregistree,
                        style: theme.textTheme.bodyLarge,
                      ),
                    ),
                  ],
                ),
              )
            else ...[
              ChoixUnique<NiveauAlerte>(
                titre: l.alerteNiveau,
                valeur: _niveau,
                onChange: (v) => setState(() => _niveau = v),
                options: [
                  OptionChoix(
                    NiveauAlerte.dangerImmediat,
                    l.alerteDanger,
                    Icons.warning_rounded,
                  ),
                  OptionChoix(
                    NiveauAlerte.preoccupation,
                    l.alertePreoccupation,
                    Icons.visibility_rounded,
                  ),
                ],
              ),
              const SizedBox(height: 20),
              ChoixUnique<DestinataireAlerte>(
                titre: l.alerteDestinataire,
                valeur: _destinataire,
                onChange: (v) => setState(() => _destinataire = v),
                options: [
                  OptionChoix(
                    DestinataireAlerte.centreSocial,
                    l.destCentreSocial,
                    Icons.diversity_3_rounded,
                  ),
                  OptionChoix(
                    DestinataireAlerte.police,
                    l.destPolice,
                    Icons.local_police_rounded,
                  ),
                  OptionChoix(
                    DestinataireAlerte.sante,
                    l.destSante,
                    Icons.local_hospital_rounded,
                  ),
                ],
              ),
              const SizedBox(height: 20),
              Row(
                children: [
                  const Icon(Icons.lock_rounded, color: Tokam.indigo),
                  const SizedBox(width: 8),
                  Expanded(
                    child: Text(
                      l.alerteSansDetail,
                      style: theme.textTheme.bodySmall,
                    ),
                  ),
                ],
              ),
            ],
          ],
        ),
      ),
    );
  }
}
