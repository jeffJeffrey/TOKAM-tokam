import 'package:flutter/material.dart';

import '../../app/etat_app.dart';
import '../../data/base_locale.dart';
import '../../data/depot_session.dart';
import '../../domain/hachage.dart';
import '../../domain/module.dart';
import '../../l10n/app_localizations.dart';
import '../composants.dart';
import '../libelles.dart';
import '../theme_tokam.dart';
import 'formulaire_parent.dart';

/// Attendance sheet. One tap per parent, nothing to write.
///
/// The phone number is typed once at registration, hashed immediately, and never
/// stored in clear. From then on a parent is a numbered tile — there is no name
/// to display because there is no name to store.
class EcranPresences extends StatefulWidget {
  const EcranPresences({
    required this.sessionId,
    required this.groupeId,
    required this.commune,
    required this.module,
    required this.onTermine,
    super.key,
  });

  final String sessionId;
  final String groupeId;
  final String commune;
  final Module module;
  final VoidCallback onTermine;

  @override
  State<EcranPresences> createState() => _EcranPresencesState();
}

class _EcranPresencesState extends State<EcranPresences> {
  List<ParticipantLigne> _participants = const [];
  final Set<String> _presents = {};
  bool _charge = false;

  DepotSession get _depot => FournisseurEtat.lire(context).depot;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) => _recharger());
  }

  Future<void> _recharger() async {
    final participants = await _depot.listerParticipants(
      groupeId: widget.groupeId,
    );
    final presences = await _depot.presencesDe(widget.sessionId);
    if (!mounted) return;
    setState(() {
      _participants = participants;
      _presents
        ..clear()
        ..addAll(
          presences.where((p) => p.present).map((p) => p.telephoneHache),
        );
      _charge = true;
    });
  }

  Future<void> _basculer(ParticipantLigne participant) async {
    final present = !_presents.contains(participant.telephoneHache);
    setState(() {
      if (present) {
        _presents.add(participant.telephoneHache);
      } else {
        _presents.remove(participant.telephoneHache);
      }
    });
    await _depot.marquerPresence(
      sessionId: widget.sessionId,
      telephoneHache: participant.telephoneHache,
      present: present,
    );
  }

  Future<void> _inscrire() async {
    final resultat = await showModalBottomSheet<NouveauParent>(
      context: context,
      isScrollControlled: true,
      builder: (_) => const FormulaireParent(),
    );
    if (resultat == null) return;

    final hash = HachageParent.prototype.hacher(resultat.telephone);
    await _depot.enregistrerParticipant(
      telephoneHache: hash,
      groupeId: widget.groupeId,
      commune: widget.commune,
      trancheAgeEnfant: resultat.trancheAge,
      langue: resultat.langue,
      sexe: resultat.sexe,
      role: resultat.role,
      handicapDeclare: resultat.handicap,
    );
    // A parent registered at the door is present at this session.
    await _depot.marquerPresence(
      sessionId: widget.sessionId,
      telephoneHache: hash,
      present: true,
    );
    await _recharger();
  }

  @override
  Widget build(BuildContext context) {
    final l = AppLocalizations.of(context);
    final theme = Theme.of(context);
    final complet = _participants.length >= DepotSession.tailleMaxGroupe;
    final taux = _participants.isEmpty
        ? 0.0
        : _presents.length / _participants.length;

    return Scaffold(
      appBar: AppBar(title: Text(l.presencesTitre)),
      body: SafeArea(
        child: !_charge
            ? const Center(child: CircularProgressIndicator())
            : Column(
                children: [
                  Padding(
                    padding: const EdgeInsets.fromLTRB(20, 0, 20, 12),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          '${l.module(widget.module.code)} · ${widget.module.titre}',
                          style: theme.textTheme.bodySmall,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                        ),
                        const SizedBox(height: 4),
                        Row(
                          children: [
                            const Icon(
                              Icons.groups_rounded,
                              size: 32,
                              color: Tokam.indigo,
                            ),
                            const SizedBox(width: 10),
                            Expanded(
                              child: Text(
                                l.presencesCompteur(
                                  _participants.length,
                                  _presents.length,
                                ),
                                style: theme.textTheme.titleMedium,
                              ),
                            ),
                          ],
                        ),
                        const SizedBox(height: 8),
                        BarreProgression(valeur: taux),
                        if (_participants.isNotEmpty) ...[
                          const SizedBox(height: 8),
                          Text(
                            l.presencesToucher,
                            style: theme.textTheme.bodySmall,
                          ),
                        ],
                      ],
                    ),
                  ),
                  Expanded(
                    child: _participants.isEmpty
                        ? Center(
                            child: Padding(
                              padding: const EdgeInsets.all(24),
                              child: Text(
                                l.presencesVide,
                                textAlign: TextAlign.center,
                                style: theme.textTheme.bodyLarge,
                              ),
                            ),
                          )
                        : GridView.builder(
                            padding: const EdgeInsets.symmetric(horizontal: 20),
                            gridDelegate:
                                const SliverGridDelegateWithMaxCrossAxisExtent(
                                  maxCrossAxisExtent: 200,
                                  mainAxisExtent: 96,
                                  crossAxisSpacing: 10,
                                  mainAxisSpacing: 10,
                                ),
                            itemCount: _participants.length,
                            itemBuilder: (context, index) {
                              final p = _participants[index];
                              return _TuileParent(
                                numero: index + 1,
                                participant: p,
                                present: _presents.contains(p.telephoneHache),
                                onBascule: () => _basculer(p),
                              );
                            },
                          ),
                  ),
                  Padding(
                    padding: const EdgeInsets.fromLTRB(20, 12, 20, 12),
                    child: Column(
                      children: [
                        if (complet)
                          Padding(
                            padding: const EdgeInsets.only(bottom: 8),
                            child: Text(
                              l.presencesComplet,
                              style: theme.textTheme.bodySmall?.copyWith(
                                color: Tokam.brique,
                              ),
                            ),
                          ),
                        BoutonSecondaire(
                          libelle: l.presencesInscrire,
                          icone: Icons.person_add_rounded,
                          onPressed: complet ? null : _inscrire,
                        ),
                        const SizedBox(height: 10),
                        GrosBouton(
                          libelle: l.presencesDemarrer,
                          icone: Icons.play_arrow_rounded,
                          couleur: Tokam.safran,
                          couleurTexte: Tokam.encre,
                          onPressed: widget.onTermine,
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

class _TuileParent extends StatelessWidget {
  const _TuileParent({
    required this.numero,
    required this.participant,
    required this.present,
    required this.onBascule,
  });

  final int numero;
  final ParticipantLigne participant;
  final bool present;
  final VoidCallback onBascule;

  @override
  Widget build(BuildContext context) {
    final l = AppLocalizations.of(context);
    final theme = Theme.of(context);
    return Semantics(
      button: true,
      checked: present,
      child: AnimatedContainer(
        duration: Tokam.animation,
        curve: Tokam.courbe,
        decoration: BoxDecoration(
          color: present ? Tokam.feuillePale : Tokam.blanc,
          borderRadius: BorderRadius.circular(Tokam.rayon),
          border: Border.all(
            color: present ? Tokam.feuille : Tokam.trame,
            width: Tokam.trait,
          ),
        ),
        child: Material(
          type: MaterialType.transparency,
          child: InkWell(
            borderRadius: BorderRadius.circular(Tokam.rayon),
            onTap: onBascule,
            child: Padding(
              padding: const EdgeInsets.all(8),
              child: Row(
                children: [
                  AnimatedSwitcher(
                    duration: Tokam.animation,
                    transitionBuilder: (enfant, a) =>
                        ScaleTransition(scale: a, child: enfant),
                    child: Icon(
                      present
                          ? Icons.check_circle_rounded
                          : Icons.circle_outlined,
                      key: ValueKey(present),
                      size: 30,
                      color: present ? Tokam.feuille : Tokam.indigo,
                    ),
                  ),
                  const SizedBox(width: 6),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: [
                        Text(
                          l.parentN(numero),
                          style: theme.textTheme.titleMedium,
                          maxLines: 1,
                          softWrap: false,
                          overflow: TextOverflow.fade,
                        ),
                        Text(
                          '${participant.trancheAgeEnfant} · ${participant.langue}',
                          style: theme.textTheme.bodySmall,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                        ),
                      ],
                    ),
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }
}
