import 'package:flutter/material.dart';

import '../../domain/hachage.dart';
import '../../domain/langue.dart';
import '../../l10n/app_localizations.dart';
import '../choix.dart';
import '../composants.dart';
import '../libelles.dart';
import '../theme_tokam.dart';

/// What the registration form hands back. The phone number leaves this object
/// only to be hashed, on the next line of the caller.
class NouveauParent {
  const NouveauParent({
    required this.telephone,
    required this.trancheAge,
    required this.langue,
    required this.role,
    this.sexe,
    this.handicap,
  });

  final String telephone;
  final String trancheAge;
  final String langue;
  final String role;
  final String? sexe;
  final bool? handicap;
}

/// Registration form: only what the sync contract allows. No name, no photo,
/// no date of birth — the fields do not exist.
class FormulaireParent extends StatefulWidget {
  const FormulaireParent({super.key});

  /// Child age brackets of the sync contract.
  static const List<String> tranches = ['0-2', '3-5', '6-11', '12-17'];

  @override
  State<FormulaireParent> createState() => _FormulaireParentState();
}

class _FormulaireParentState extends State<FormulaireParent> {
  final _telephone = TextEditingController();
  String _trancheAge = '6-11';
  String _langue = 'ybb';
  String _role = 'mere';
  String? _sexe = 'F';
  bool? _handicap = false;
  bool _erreur = false;

  @override
  void dispose() {
    _telephone.dispose();
    super.dispose();
  }

  void _valider() {
    if (!HachageParent.estPlausible(_telephone.text)) {
      setState(() => _erreur = true);
      return;
    }
    Navigator.of(context).pop(
      NouveauParent(
        telephone: _telephone.text,
        trancheAge: _trancheAge,
        langue: _langue,
        role: _role,
        sexe: _sexe,
        handicap: _handicap,
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final l = AppLocalizations.of(context);
    final theme = Theme.of(context);
    return Padding(
      padding: EdgeInsets.only(
        left: 20,
        right: 20,
        bottom: MediaQuery.of(context).viewInsets.bottom + 20,
      ),
      child: SingleChildScrollView(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(l.inscriptionTitre, style: theme.textTheme.headlineMedium),
            const SizedBox(height: 8),
            Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Icon(Icons.lock_rounded, color: Tokam.indigo),
                const SizedBox(width: 8),
                Expanded(
                  child: Text(
                    l.inscriptionAide,
                    style: theme.textTheme.bodySmall,
                  ),
                ),
              ],
            ),
            const SizedBox(height: 16),
            TextField(
              controller: _telephone,
              keyboardType: TextInputType.phone,
              style: const TextStyle(fontSize: Tokam.texteMd),
              decoration: InputDecoration(
                labelText: l.inscriptionTelephone,
                prefixIcon: const Icon(Icons.phone_rounded),
                errorText: _erreur ? l.inscriptionErreurTelephone : null,
                errorMaxLines: 3,
                errorStyle: const TextStyle(fontSize: Tokam.texteSm),
              ),
            ),
            const SizedBox(height: 16),
            ChoixUnique<String?>(
              titre: l.inscriptionSexe,
              valeur: _sexe,
              onChange: (v) => setState(() => _sexe = v),
              options: [
                OptionChoix('F', l.sexeF, Icons.woman_rounded),
                OptionChoix('M', l.sexeM, Icons.man_rounded),
                OptionChoix(null, l.nonDit, Icons.remove_rounded),
              ],
            ),
            const SizedBox(height: 16),
            ChoixUnique<String>(
              titre: l.inscriptionRole,
              valeur: _role,
              onChange: (v) => setState(() => _role = v),
              options: [
                for (final code in const [
                  'mere',
                  'pere',
                  'grand_parent',
                  'tuteur',
                  'autre',
                ])
                  OptionChoix(
                    code,
                    l.role(code),
                    Icons.family_restroom_rounded,
                  ),
              ],
            ),
            const SizedBox(height: 16),
            ChoixUnique<String>(
              titre: l.inscriptionTranche,
              valeur: _trancheAge,
              onChange: (v) => setState(() => _trancheAge = v),
              options: [
                for (final t in FormulaireParent.tranches)
                  OptionChoix(t, t, Icons.child_care_rounded),
              ],
            ),
            const SizedBox(height: 16),
            ChoixUnique<String>(
              titre: l.inscriptionLangue,
              valeur: _langue,
              onChange: (v) => setState(() => _langue = v),
              options: [
                for (final langue in Langue.values)
                  OptionChoix(
                    langue.code,
                    l.langue(langue),
                    Icons.translate_rounded,
                  ),
              ],
            ),
            const SizedBox(height: 16),
            ChoixUnique<bool?>(
              titre: l.inscriptionHandicap,
              valeur: _handicap,
              onChange: (v) => setState(() => _handicap = v),
              options: [
                OptionChoix(false, l.non, Icons.remove_circle_outline_rounded),
                OptionChoix(true, l.oui, Icons.accessible_rounded),
                OptionChoix(null, l.nonDit, Icons.help_outline_rounded),
              ],
            ),
            const SizedBox(height: 12),
            Text(
              l.inscriptionSansDonneeEnfant,
              style: theme.textTheme.bodySmall,
            ),
            const SizedBox(height: 16),
            GrosBouton(
              libelle: l.inscriptionValider,
              icone: Icons.check_rounded,
              onPressed: _valider,
            ),
          ],
        ),
      ),
    );
  }
}
