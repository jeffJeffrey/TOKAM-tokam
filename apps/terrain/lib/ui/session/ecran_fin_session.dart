import 'dart:async';

import 'package:flutter/material.dart';

import '../../app/etat_app.dart';
import '../../data/base_locale.dart';
import '../../l10n/app_localizations.dart';
import '../composants.dart';
import '../libelles.dart';
import '../theme_tokam.dart';
import 'vue_modele_session.dart';

/// End of session: what actually happened, the facilitator's signature, and the
/// certificates the guide allows to be issued.
///
/// The fidelity figures shown here were not typed by anyone — they come from the
/// navigation, per ADR 0004. The signature is the one thing that cannot be
/// measured and must still be given. Signing closes the session and puts it in
/// the outgoing queue.
class EcranFinSession extends StatefulWidget {
  const EcranFinSession({
    required this.vueModele,
    required this.sessionId,
    required this.modulesDuCycle,
    super.key,
  });

  final VueModeleSession vueModele;
  final String sessionId;

  /// Modules of the full cycle. A certificate requires every one of them.
  final List<num> modulesDuCycle;

  @override
  State<EcranFinSession> createState() => _EcranFinSessionState();
}

class _EcranFinSessionState extends State<EcranFinSession> {
  final _signature = TextEditingController();
  bool _enregistre = false;
  bool _devoirRevu = true;
  double _evaluation = 0.7;
  List<PresenceLigne> _presences = const [];
  int _delivres = 0;
  int _enAttente = 0;

  int get _questions => widget.vueModele.module.questionsEvaluation.isEmpty
      ? 4
      : widget.vueModele.module.questionsEvaluation.length;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) => _enregistrerFidelite());
  }

  @override
  void dispose() {
    _signature.dispose();
    widget.vueModele.dispose();
    super.dispose();
  }

  Future<void> _enregistrerFidelite() async {
    final depot = FournisseurEtat.lire(context).depot;
    widget.vueModele.terminer();
    await depot.enregistrerFidelite(
      widget.sessionId,
      widget.vueModele.lignesFidelite,
    );
    final presences = await depot.presencesDe(widget.sessionId);
    if (!mounted) return;
    setState(() => _presences = presences);
  }

  Future<void> _signerEtCloturer() async {
    final signature = _signature.text.trim();
    if (signature.isEmpty) return;
    final etat = FournisseurEtat.lire(context);
    final vm = widget.vueModele;

    await etat.depot.signerSession(widget.sessionId, signature);
    await etat.depot.cloturerSession(
      sessionId: widget.sessionId,
      fin: DateTime.now(),
      sequencesPrevues: vm.nombreDeSequences,
      sequencesRealisees: vm.sequencesRealisees,
      fidelite: vm.tauxFideliteCourant,
      devoirRevu: _devoirRevu,
      evaluationQuestions: _questions,
      evaluationMoyenne: _evaluation,
      audioJoue: vm.audioJoue,
    );

    // Certificates are attempted for every parent present. The repository
    // refuses any parent who missed a session of the cycle — this screen only
    // reports the outcome, it does not decide it.
    for (final presence in _presences.where((p) => p.present)) {
      final certificat = await etat.depot.delivrerCertificat(
        telephoneHache: presence.telephoneHache,
        modulesDuCycle: widget.modulesDuCycle,
        facilitateurRef: await etat.reglages.relaisId(),
      );
      if (certificat == null) {
        _enAttente++;
      } else {
        _delivres++;
      }
    }

    await etat.rafraichir();
    unawaited(etat.envoyerSiPossible());
    if (!mounted) return;
    setState(() => _enregistre = true);
  }

  @override
  Widget build(BuildContext context) {
    final l = AppLocalizations.of(context);
    final theme = Theme.of(context);
    final vm = widget.vueModele;
    final taux = vm.tauxFideliteCourant;
    final presents = _presences.where((p) => p.present).length;

    return Scaffold(
      appBar: AppBar(title: Text(l.finTitre), automaticallyImplyLeading: false),
      bottomNavigationBar: SafeArea(
        child: Padding(
          padding: const EdgeInsets.fromLTRB(20, 8, 20, 12),
          child: _enregistre
              ? GrosBouton(
                  libelle: l.finRetourAccueil,
                  icone: Icons.home_rounded,
                  onPressed: () =>
                      Navigator.of(context).popUntil((route) => route.isFirst),
                )
              : GrosBouton(
                  libelle: l.finSigner,
                  icone: Icons.draw_rounded,
                  couleur: Tokam.feuille,
                  onPressed: _signature.text.trim().isEmpty
                      ? null
                      : _signerEtCloturer,
                ),
        ),
      ),
      body: SafeArea(
        child: ListView(
          padding: const EdgeInsets.fromLTRB(20, 0, 20, 24),
          children: [
            Text(l.finCeQuiAEteFait, style: theme.textTheme.headlineMedium),
            const SizedBox(height: 12),
            Row(
              children: [
                Expanded(
                  child: Indicateur(
                    valeur: l.kpiPourcent(pourcent(taux)),
                    libelle: l.finFidelite,
                    icone: Icons.verified_rounded,
                    couleur: taux >= 0.8 ? Tokam.feuille : Tokam.brique,
                    progression: taux,
                  ),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: Indicateur(
                    valeur: '$presents',
                    libelle: l.finPresents,
                    icone: Icons.groups_rounded,
                  ),
                ),
              ],
            ),
            const SizedBox(height: 8),
            Text(l.finMesureAuto, style: theme.textTheme.bodySmall),
            const SizedBox(height: 20),
            if (!_enregistre) ...[
              Carte(
                padding: const EdgeInsets.symmetric(
                  horizontal: 16,
                  vertical: 8,
                ),
                child: SwitchListTile(
                  contentPadding: EdgeInsets.zero,
                  value: _devoirRevu,
                  onChanged: (v) => setState(() => _devoirRevu = v),
                  secondary: const Icon(
                    Icons.assignment_turned_in_rounded,
                    color: Tokam.indigo,
                    size: 30,
                  ),
                  title: Text(
                    l.finDevoirRevu,
                    style: theme.textTheme.bodyMedium,
                  ),
                ),
              ),
              const SizedBox(height: 12),
              Carte(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    TitreSection(
                      texte: l.finEvaluation,
                      icone: Icons.fact_check_rounded,
                    ),
                    Text(
                      l.finEvaluationAide(_questions),
                      style: theme.textTheme.bodySmall,
                    ),
                    Slider(
                      value: _evaluation,
                      divisions: 10,
                      label: l.finEvaluationValeur(pourcent(_evaluation)),
                      onChanged: (v) => setState(() => _evaluation = v),
                    ),
                    Text(
                      l.finEvaluationValeur(pourcent(_evaluation)),
                      style: theme.textTheme.titleMedium,
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 20),
              TitreSection(texte: l.finSignature, icone: Icons.draw_rounded),
              Text(l.finSignatureAide, style: theme.textTheme.bodySmall),
              const SizedBox(height: 12),
              TextField(
                controller: _signature,
                style: const TextStyle(fontSize: Tokam.texteMd),
                onChanged: (_) => setState(() {}),
                decoration: InputDecoration(
                  labelText: l.finSignatureChamp,
                  hintText: l.finSignatureExemple,
                  prefixIcon: const Icon(Icons.badge_rounded),
                ),
              ),
            ] else
              _Resultat(
                delivres: _delivres,
                enAttente: _enAttente,
                aucunPresent: presents == 0,
                cycle: widget.modulesDuCycle.length,
              ),
          ],
        ),
      ),
    );
  }
}

/// Certificate outcome. A refusal is explained by the rule, never presented as
/// a failure of the parent.
class _Resultat extends StatelessWidget {
  const _Resultat({
    required this.delivres,
    required this.enAttente,
    required this.aucunPresent,
    required this.cycle,
  });

  final int delivres;
  final int enAttente;
  final bool aucunPresent;
  final int cycle;

  @override
  Widget build(BuildContext context) {
    final l = AppLocalizations.of(context);
    final theme = Theme.of(context);
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        TweenAnimationBuilder<double>(
          tween: Tween(begin: 0.7, end: 1),
          duration: const Duration(milliseconds: 500),
          curve: Curves.easeOutBack,
          builder: (context, e, enfant) =>
              Transform.scale(scale: e, child: enfant),
          child: Carte(
            couleur: Tokam.feuillePale,
            child: Row(
              children: [
                const Icon(
                  Icons.check_circle_rounded,
                  size: 44,
                  color: Tokam.feuille,
                ),
                const SizedBox(width: 14),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        l.finEnregistree,
                        style: theme.textTheme.titleMedium,
                      ),
                      Text(l.finEnFile, style: theme.textTheme.bodySmall),
                    ],
                  ),
                ),
              ],
            ),
          ),
        ),
        const SizedBox(height: 20),
        TitreSection(
          texte: l.finCertificats,
          icone: Icons.workspace_premium_rounded,
          couleur: Tokam.safran,
        ),
        if (aucunPresent)
          Text(l.finAucunPresent, style: theme.textTheme.bodyMedium),
        if (delivres > 0)
          Text(
            l.finCertificatsDelivres(delivres),
            style: theme.textTheme.bodyLarge?.copyWith(color: Tokam.feuille),
          ),
        if (enAttente > 0) ...[
          const SizedBox(height: 8),
          Text(
            l.finCertificatsAttente(cycle, enAttente),
            style: theme.textTheme.bodyMedium,
          ),
        ],
      ],
    );
  }
}
