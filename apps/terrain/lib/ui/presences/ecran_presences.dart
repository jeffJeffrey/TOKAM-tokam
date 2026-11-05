import 'package:flutter/material.dart';

import '../../data/base_locale.dart';
import '../../data/depot_session.dart';
import '../../domain/hachage.dart';
import '../composants.dart';
import '../theme_tokam.dart';

/// Attendance sheet. One tap per parent, nothing to write.
///
/// The phone number is typed once at registration, hashed immediately, and never
/// stored in clear. From then on a parent is a row with a commune and an age
/// bracket — there is no name to display because there is no name to store.
class EcranPresences extends StatefulWidget {
  const EcranPresences({
    required this.depot,
    required this.sessionId,
    required this.onTermine,
    super.key,
  });

  final DepotSession depot;
  final String sessionId;
  final VoidCallback onTermine;

  @override
  State<EcranPresences> createState() => _EcranPresencesState();
}

class _EcranPresencesState extends State<EcranPresences> {
  List<ParticipantLigne> _participants = const [];
  final Set<String> _presents = {};
  bool _charge = false;

  @override
  void initState() {
    super.initState();
    _recharger();
  }

  Future<void> _recharger() async {
    final participants = await widget.depot.listerParticipants();
    final presences = await widget.depot.presencesDe(widget.sessionId);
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
    await widget.depot.marquerPresence(
      sessionId: widget.sessionId,
      telephoneHache: participant.telephoneHache,
      present: present,
    );
    if (!mounted) return;
    setState(() {
      if (present) {
        _presents.add(participant.telephoneHache);
      } else {
        _presents.remove(participant.telephoneHache);
      }
    });
  }

  Future<void> _inscrire() async {
    final resultat = await showModalBottomSheet<_NouveauParent>(
      context: context,
      isScrollControlled: true,
      builder: (_) => const _FormulaireParent(),
    );
    if (resultat == null) return;

    await widget.depot.enregistrerParticipant(
      telephoneHache: HachageParent.prototype.hacher(resultat.telephone),
      commune: resultat.commune,
      trancheAgeEnfant: resultat.trancheAge,
      langue: resultat.langue,
    );
    await _recharger();
  }

  @override
  Widget build(BuildContext context) {
    final complet = _participants.length >= DepotSession.tailleMaxGroupe;

    return Scaffold(
      appBar: AppBar(title: const Text('Liste de presence')),
      body: SafeArea(
        child: !_charge
            ? const Center(child: CircularProgressIndicator())
            : Column(
                children: [
                  Padding(
                    padding: const EdgeInsets.all(20),
                    child: Row(
                      children: [
                        const Icon(Icons.groups, size: 32, color: Tokam.indigo),
                        const SizedBox(width: 12),
                        Expanded(
                          child: Text(
                            '${_presents.length} present(s) sur '
                            '${_participants.length} inscrit(s)',
                            style: Theme.of(context).textTheme.bodyLarge,
                          ),
                        ),
                      ],
                    ),
                  ),
                  if (_participants.isEmpty)
                    Expanded(
                      child: Center(
                        child: Padding(
                          padding: const EdgeInsets.all(24),
                          child: Text(
                            'Aucun parent inscrit sur cet appareil. '
                            'Inscrivez le premier parent pour commencer.',
                            textAlign: TextAlign.center,
                            style: Theme.of(context).textTheme.bodyLarge,
                          ),
                        ),
                      ),
                    )
                  else
                    Expanded(
                      child: ListView.builder(
                        padding: const EdgeInsets.symmetric(horizontal: 20),
                        itemCount: _participants.length,
                        itemBuilder: (context, index) {
                          final participant = _participants[index];
                          return _LigneParent(
                            numero: index + 1,
                            participant: participant,
                            present: _presents.contains(
                              participant.telephoneHache,
                            ),
                            onBascule: () => _basculer(participant),
                          );
                        },
                      ),
                    ),
                  Padding(
                    padding: const EdgeInsets.all(20),
                    child: Column(
                      children: [
                        if (complet)
                          Padding(
                            padding: const EdgeInsets.only(bottom: 12),
                            child: Text(
                              'Groupe complet : le guide fixe 20 parents maximum '
                              'par facilitateur.',
                              style: Theme.of(context).textTheme.bodyMedium
                                  ?.copyWith(color: Tokam.brique),
                            ),
                          ),
                        OutlinedButton.icon(
                          onPressed: complet ? null : _inscrire,
                          icon: const Icon(Icons.person_add, size: 32),
                          label: const Text('Inscrire un parent'),
                        ),
                        const SizedBox(height: 12),
                        GrosBouton(
                          libelle: 'Demarrer la seance',
                          icone: Icons.play_arrow,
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

class _LigneParent extends StatelessWidget {
  const _LigneParent({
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
    return Padding(
      padding: const EdgeInsets.only(bottom: 12),
      child: SizedBox(
        height: Tokam.cibleTactile + 8,
        child: OutlinedButton(
          onPressed: onBascule,
          style: OutlinedButton.styleFrom(
            backgroundColor: present
                ? Tokam.feuille.withValues(alpha: 0.10)
                : null,
            side: BorderSide(
              color: present ? Tokam.feuille : Tokam.indigo,
              width: Tokam.trait,
            ),
          ),
          child: Row(
            children: [
              Icon(
                present ? Icons.check_circle : Icons.circle_outlined,
                size: 36,
                color: present ? Tokam.feuille : Tokam.indigo,
              ),
              const SizedBox(width: 16),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    Text(
                      'Parent $numero — ${participant.commune}',
                      style: Theme.of(context).textTheme.bodyLarge,
                    ),
                    Text(
                      'Enfant ${participant.trancheAgeEnfant} ans · '
                      '${participant.langue}',
                      style: Theme.of(context).textTheme.bodyMedium,
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _NouveauParent {
  const _NouveauParent(
    this.telephone,
    this.commune,
    this.trancheAge,
    this.langue,
  );

  final String telephone;
  final String commune;
  final String trancheAge;
  final String langue;
}

/// Registration form. Four fields, and the phone number leaves as a hash.
class _FormulaireParent extends StatefulWidget {
  const _FormulaireParent();

  @override
  State<_FormulaireParent> createState() => _FormulaireParentState();
}

class _FormulaireParentState extends State<_FormulaireParent> {
  final _telephone = TextEditingController();
  final _commune = TextEditingController();
  String _trancheAge = '6-9';
  String _langue = 'ybb';
  String? _erreur;

  @override
  void dispose() {
    _telephone.dispose();
    _commune.dispose();
    super.dispose();
  }

  void _valider() {
    if (!HachageParent.estPlausible(_telephone.text)) {
      setState(
        () => _erreur =
            'Numero attendu : 9 chiffres commencant par 6, par exemple 6 99 00 11 22.',
      );
      return;
    }
    if (_commune.text.trim().isEmpty) {
      setState(() => _erreur = 'La commune est obligatoire.');
      return;
    }
    Navigator.of(context).pop(
      _NouveauParent(
        _telephone.text,
        _commune.text.trim(),
        _trancheAge,
        _langue,
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: EdgeInsets.only(
        left: 20,
        right: 20,
        top: 20,
        bottom: MediaQuery.of(context).viewInsets.bottom + 20,
      ),
      child: SingleChildScrollView(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              'Inscrire un parent',
              style: Theme.of(context).textTheme.headlineMedium,
            ),
            const SizedBox(height: 16),
            Text(
              'Le numero sert uniquement a reconnaitre le parent d une seance a '
              'l autre. Il est transforme des la saisie et n est jamais conserve '
              'en clair.',
              style: Theme.of(context).textTheme.bodyMedium,
            ),
            const SizedBox(height: 20),
            TextField(
              controller: _telephone,
              keyboardType: TextInputType.phone,
              style: const TextStyle(fontSize: Tokam.texteMd),
              decoration: const InputDecoration(
                labelText: 'Numero de telephone',
                border: OutlineInputBorder(),
              ),
            ),
            const SizedBox(height: 16),
            TextField(
              controller: _commune,
              style: const TextStyle(fontSize: Tokam.texteMd),
              decoration: const InputDecoration(
                labelText: 'Commune',
                border: OutlineInputBorder(),
              ),
            ),
            const SizedBox(height: 16),
            _Choix(
              titre: 'Tranche d age de l enfant',
              options: const ['0-2', '3-5', '6-9', '10-13', '14-17'],
              valeur: _trancheAge,
              onChange: (valeur) => setState(() => _trancheAge = valeur),
            ),
            const SizedBox(height: 16),
            _Choix(
              titre: 'Langue du parent',
              options: const ['fr', 'pcm', 'ybb'],
              valeur: _langue,
              onChange: (valeur) => setState(() => _langue = valeur),
            ),
            if (_erreur != null) ...[
              const SizedBox(height: 16),
              Text(
                _erreur!,
                style: Theme.of(
                  context,
                ).textTheme.bodyMedium?.copyWith(color: Tokam.brique),
              ),
            ],
            const SizedBox(height: 24),
            GrosBouton(
              libelle: 'Inscrire',
              icone: Icons.check,
              onPressed: _valider,
            ),
          ],
        ),
      ),
    );
  }
}

class _Choix extends StatelessWidget {
  const _Choix({
    required this.titre,
    required this.options,
    required this.valeur,
    required this.onChange,
  });

  final String titre;
  final List<String> options;
  final String valeur;
  final ValueChanged<String> onChange;

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(titre, style: Theme.of(context).textTheme.bodyLarge),
        const SizedBox(height: 8),
        Wrap(
          spacing: 8,
          runSpacing: 8,
          children: [
            for (final option in options)
              SizedBox(
                height: Tokam.cibleTactile,
                child: OutlinedButton(
                  onPressed: () => onChange(option),
                  style: OutlinedButton.styleFrom(
                    backgroundColor: option == valeur
                        ? Tokam.indigo.withValues(alpha: 0.10)
                        : null,
                  ),
                  child: Text(option),
                ),
              ),
          ],
        ),
      ],
    );
  }
}
