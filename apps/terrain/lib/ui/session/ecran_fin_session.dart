import 'package:flutter/material.dart';

import '../../data/base_locale.dart';
import '../../data/depot_session.dart';
import '../composants.dart';
import '../theme_tokam.dart';
import 'vue_modele_session.dart';

/// End of session: what actually happened, the facilitator's signature, and the
/// certificates the guide allows to be issued.
///
/// The fidelity figures shown here were not typed by anyone — they come from the
/// navigation, per ADR 0004. The signature is the one thing that cannot be
/// measured and must still be given.
class EcranFinSession extends StatefulWidget {
  const EcranFinSession({
    required this.vueModele,
    required this.depot,
    required this.sessionId,
    required this.modulesDuCycle,
    required this.facilitateurRef,
    super.key,
  });

  final VueModeleSession vueModele;
  final DepotSession depot;
  final String sessionId;

  /// Modules of the full cycle. A certificate requires every one of them.
  final List<num> modulesDuCycle;
  final String facilitateurRef;

  @override
  State<EcranFinSession> createState() => _EcranFinSessionState();
}

class _EcranFinSessionState extends State<EcranFinSession> {
  final _signature = TextEditingController();
  bool _enregistre = false;
  List<PresenceLigne> _presences = const [];
  final List<String> _certificatsDelivres = [];
  final List<String> _certificatsRefuses = [];

  @override
  void initState() {
    super.initState();
    _enregistrerFidelite();
  }

  @override
  void dispose() {
    _signature.dispose();
    super.dispose();
  }

  Future<void> _enregistrerFidelite() async {
    widget.vueModele.terminer();
    await widget.depot.enregistrerFidelite(
      widget.sessionId,
      widget.vueModele.lignesFidelite,
    );
    final presences = await widget.depot.presencesDe(widget.sessionId);
    if (!mounted) return;
    setState(() => _presences = presences);
  }

  Future<void> _signerEtCloturer() async {
    final signature = _signature.text.trim();
    if (signature.isEmpty) return;

    await widget.depot.signerSession(widget.sessionId, signature);

    // Certificates are attempted for every parent present. The repository
    // refuses any parent who missed a session of the cycle — this screen only
    // reports the outcome, it does not decide it.
    for (final presence in _presences.where((p) => p.present)) {
      final certificat = await widget.depot.delivrerCertificat(
        telephoneHache: presence.telephoneHache,
        modulesDuCycle: widget.modulesDuCycle,
        facilitateurRef: widget.facilitateurRef,
      );
      final court = presence.telephoneHache.substring(0, 8);
      if (certificat == null) {
        _certificatsRefuses.add(court);
      } else {
        _certificatsDelivres.add(court);
      }
    }

    if (!mounted) return;
    setState(() => _enregistre = true);
  }

  @override
  Widget build(BuildContext context) {
    final vm = widget.vueModele;
    final taux = vm.tauxFideliteCourant;
    final presents = _presences.where((p) => p.present).length;

    return Scaffold(
      appBar: AppBar(title: const Text('Fin de la seance')),
      body: SafeArea(
        child: SingleChildScrollView(
          padding: const EdgeInsets.all(20),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                'Ce qui a ete fait',
                style: Theme.of(context).textTheme.headlineMedium,
              ),
              const SizedBox(height: 16),
              _Chiffre(
                icone: Icons.checklist,
                valeur: '${(taux * 100).round()} %',
                libelle: 'des sequences du module realisees',
                couleur: taux >= 0.8 ? Tokam.feuille : Tokam.brique,
              ),
              _Chiffre(
                icone: Icons.groups,
                valeur: '$presents',
                libelle: 'parent(s) present(s)',
                couleur: Tokam.indigo,
              ),
              const SizedBox(height: 12),
              Text(
                'Ces chiffres viennent du deroule de la seance. Personne ne les '
                'a saisis.',
                style: Theme.of(context).textTheme.bodyMedium,
              ),
              const SizedBox(height: 32),
              if (!_enregistre) ...[
                Text(
                  'Signature du facilitateur',
                  style: Theme.of(context).textTheme.headlineMedium,
                ),
                const SizedBox(height: 12),
                Text(
                  'Le guide demande votre signature sur la liste de presence et '
                  'sur le controle de fidelite. La mesure automatique ne la '
                  'remplace pas.',
                  style: Theme.of(context).textTheme.bodyMedium,
                ),
                const SizedBox(height: 16),
                TextField(
                  controller: _signature,
                  style: const TextStyle(fontSize: Tokam.texteMd),
                  onChanged: (_) => setState(() {}),
                  decoration: const InputDecoration(
                    labelText: 'Nom et qualite',
                    hintText: 'Ex. : NGUEMO Marie, relais communautaire',
                    border: OutlineInputBorder(),
                  ),
                ),
                const SizedBox(height: 24),
                GrosBouton(
                  libelle: 'Signer et cloturer',
                  icone: Icons.draw,
                  onPressed: _signature.text.trim().isEmpty
                      ? null
                      : _signerEtCloturer,
                ),
              ] else ...[
                _Resultat(
                  delivres: _certificatsDelivres,
                  refuses: _certificatsRefuses,
                  cycle: widget.modulesDuCycle,
                ),
                const SizedBox(height: 24),
                GrosBouton(
                  libelle: 'Terminer',
                  icone: Icons.home,
                  onPressed: () =>
                      Navigator.of(context).popUntil((route) => route.isFirst),
                ),
              ],
            ],
          ),
        ),
      ),
    );
  }
}

class _Chiffre extends StatelessWidget {
  const _Chiffre({
    required this.icone,
    required this.valeur,
    required this.libelle,
    required this.couleur,
  });

  final IconData icone;
  final String valeur;
  final String libelle;
  final Color couleur;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 8),
      child: Row(
        children: [
          Icon(icone, size: 36, color: couleur),
          const SizedBox(width: 16),
          Text(
            valeur,
            style: Theme.of(
              context,
            ).textTheme.headlineMedium?.copyWith(color: couleur),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Text(libelle, style: Theme.of(context).textTheme.bodyMedium),
          ),
        ],
      ),
    );
  }
}

/// Certificate outcome. A refusal is explained by the rule, never presented as
/// a failure of the parent.
class _Resultat extends StatelessWidget {
  const _Resultat({
    required this.delivres,
    required this.refuses,
    required this.cycle,
  });

  final List<String> delivres;
  final List<String> refuses;
  final List<num> cycle;

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          children: [
            const Icon(Icons.check_circle, size: 36, color: Tokam.feuille),
            const SizedBox(width: 12),
            Expanded(
              child: Text(
                'Seance signee et enregistree sur l appareil.',
                style: Theme.of(context).textTheme.bodyLarge,
              ),
            ),
          ],
        ),
        const SizedBox(height: 24),
        Text('Certificats', style: Theme.of(context).textTheme.headlineMedium),
        const SizedBox(height: 12),
        if (delivres.isEmpty && refuses.isEmpty)
          Text(
            'Aucun parent present : aucun certificat a examiner.',
            style: Theme.of(context).textTheme.bodyMedium,
          ),
        if (delivres.isNotEmpty)
          Text(
            '${delivres.length} certificat(s) delivre(s).',
            style: Theme.of(
              context,
            ).textTheme.bodyLarge?.copyWith(color: Tokam.feuille),
          ),
        if (refuses.isNotEmpty) ...[
          const SizedBox(height: 12),
          Text(
            '${refuses.length} parent(s) n ont pas encore droit au certificat : '
            'le guide le reserve a ceux qui ont suivi les '
            '${cycle.length} sessions du cycle. Il leur reste des seances a '
            'faire, ce n est pas un refus definitif.',
            style: Theme.of(context).textTheme.bodyMedium,
          ),
        ],
      ],
    );
  }
}
