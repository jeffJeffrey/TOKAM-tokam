import 'package:flutter/material.dart';

import '../../app/etat_app.dart';
import '../../domain/langue.dart';
import '../../domain/paquet_sync.dart';
import '../../l10n/app_localizations.dart';
import '../choix.dart';
import '../composants.dart';
import '../libelles.dart';
import '../theme_tokam.dart';

/// New parents' group: a name, a commune of the Menoua, a language.
class EcranGroupe extends StatefulWidget {
  const EcranGroupe({super.key});

  static const List<String> communesMenoua = [
    'Dschang',
    'Fokoué',
    'Fongo-Tongo',
    'Nkong-Ni',
    'Penka-Michel',
    'Santchou',
  ];

  @override
  State<EcranGroupe> createState() => _EcranGroupeState();
}

class _EcranGroupeState extends State<EcranGroupe> {
  final _nom = TextEditingController();
  String _commune = 'Dschang';
  Langue _langue = Langue.ybb;

  @override
  void dispose() {
    _nom.dispose();
    super.dispose();
  }

  Future<void> _creer() async {
    final nom = _nom.text.trim();
    if (nom.isEmpty) return;
    await FournisseurEtat.lire(context).creerGroupe(
      id: nouvelUuid(),
      nom: nom,
      langue: _langue.code,
      commune: _commune,
    );
    if (mounted) Navigator.of(context).maybePop();
  }

  @override
  Widget build(BuildContext context) {
    final l = AppLocalizations.of(context);
    return Scaffold(
      appBar: AppBar(title: Text(l.groupeTitre)),
      bottomNavigationBar: SafeArea(
        child: Padding(
          padding: const EdgeInsets.fromLTRB(20, 8, 20, 12),
          child: GrosBouton(
            libelle: l.groupeCreer,
            icone: Icons.group_add_rounded,
            onPressed: _nom.text.trim().isEmpty ? null : _creer,
          ),
        ),
      ),
      body: SafeArea(
        child: ListView(
          padding: const EdgeInsets.fromLTRB(20, 0, 20, 24),
          children: [
            TextField(
              controller: _nom,
              onChanged: (_) => setState(() {}),
              style: const TextStyle(fontSize: Tokam.texteMd),
              decoration: InputDecoration(
                labelText: l.groupeNom,
                hintText: l.groupeNomExemple,
                prefixIcon: const Icon(Icons.groups_rounded),
              ),
            ),
            const SizedBox(height: 24),
            ChoixUnique<String>(
              titre: l.groupeCommune,
              valeur: _commune,
              onChange: (v) => setState(() => _commune = v),
              options: [
                for (final c in EcranGroupe.communesMenoua)
                  OptionChoix(c, c, Icons.place_rounded),
              ],
            ),
            const SizedBox(height: 24),
            ChoixUnique<Langue>(
              titre: l.groupeLangue,
              valeur: _langue,
              onChange: (v) => setState(() => _langue = v),
              options: [
                for (final langue in const [Langue.ybb, Langue.fr, Langue.pcm])
                  OptionChoix(
                    langue,
                    l.langue(langue),
                    Icons.translate_rounded,
                  ),
              ],
            ),
          ],
        ),
      ),
    );
  }
}
