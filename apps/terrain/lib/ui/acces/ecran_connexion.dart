import 'package:flutter/material.dart';

import '../../app/etat_app.dart';
import '../../data/depot_compte.dart';
import '../../l10n/app_localizations.dart';
import '../composants.dart';
import '../logo_tokam.dart';
import '../theme_tokam.dart';

String messageErreur(AppLocalizations l, ErreurConnexion e) => switch (e) {
  ErreurConnexion.identifiants => l.connexionErreurIdentifiants,
  ErreurConnexion.limite => l.connexionErreurLimite,
  ErreurConnexion.desactive => l.connexionErreurDesactive,
  ErreurConnexion.role => l.connexionErreurRole,
  ErreurConnexion.code => l.connexionErreurCode,
  ErreurConnexion.horsLigne => l.connexionErreurHorsLigne,
  ErreurConnexion.serveur => l.connexionErreurServeur,
};

/// First launch: the relay signs in with the account created on the platform.
/// One main action (sign in); the activation code and the demonstration are
/// secondary.
class EcranConnexion extends StatefulWidget {
  const EcranConnexion({super.key});

  @override
  State<EcranConnexion> createState() => _EcranConnexionState();
}

class _EcranConnexionState extends State<EcranConnexion> {
  final _identifiant = TextEditingController();
  final _motDePasse = TextEditingController();
  bool _enCours = false;
  bool _masque = true;
  ErreurConnexion? _erreur;

  @override
  void dispose() {
    _identifiant.dispose();
    _motDePasse.dispose();
    super.dispose();
  }

  Future<void> _connecter() async {
    if (_identifiant.text.trim().isEmpty || _motDePasse.text.isEmpty) {
      setState(() => _erreur = ErreurConnexion.identifiants);
      return;
    }
    setState(() {
      _enCours = true;
      _erreur = null;
    });
    final r = await FournisseurEtat.lire(
      context,
    ).connecter(_identifiant.text, _motDePasse.text);
    if (!mounted) return;
    setState(() {
      _enCours = false;
      _erreur = r.erreur;
    });
  }

  void _code({String? initial}) {
    Navigator.of(context).push(
      MaterialPageRoute<void>(builder: (_) => EcranCode(codeInitial: initial)),
    );
  }

  @override
  Widget build(BuildContext context) {
    final l = AppLocalizations.of(context);
    final theme = Theme.of(context);
    return Scaffold(
      body: SafeArea(
        child: ListView(
          padding: const EdgeInsets.fromLTRB(24, 32, 24, 32),
          children: [
            const Center(child: LogoTokam(hauteur: 72)),
            const SizedBox(height: 20),
            Text(
              l.connexionTitre,
              textAlign: TextAlign.center,
              style: theme.textTheme.headlineMedium,
            ),
            const SizedBox(height: 8),
            Text(
              l.connexionIntro,
              textAlign: TextAlign.center,
              style: theme.textTheme.bodyLarge,
            ),
            const SizedBox(height: 24),
            TextField(
              key: const Key('identifiant'),
              controller: _identifiant,
              keyboardType: TextInputType.emailAddress,
              autocorrect: false,
              textInputAction: TextInputAction.next,
              autofillHints: const [AutofillHints.username],
              style: const TextStyle(fontSize: Tokam.texteMd),
              decoration: InputDecoration(
                labelText: l.connexionIdentifiant,
                prefixIcon: const Icon(Icons.person_rounded),
              ),
            ),
            const SizedBox(height: 16),
            TextField(
              key: const Key('motDePasse'),
              controller: _motDePasse,
              obscureText: _masque,
              autofillHints: const [AutofillHints.password],
              onSubmitted: (_) => _connecter(),
              style: const TextStyle(fontSize: Tokam.texteMd),
              decoration: InputDecoration(
                labelText: l.connexionMotDePasse,
                prefixIcon: const Icon(Icons.lock_rounded),
                suffixIcon: IconButton(
                  iconSize: 28,
                  onPressed: () => setState(() => _masque = !_masque),
                  icon: Icon(
                    _masque
                        ? Icons.visibility_rounded
                        : Icons.visibility_off_rounded,
                  ),
                ),
              ),
            ),
            if (_erreur != null) ...[
              const SizedBox(height: 16),
              _Erreur(texte: messageErreur(l, _erreur!)),
            ],
            const SizedBox(height: 20),
            GrosBouton(
              libelle: _enCours ? l.connexionEnCours : l.connexionValider,
              icone: Icons.login_rounded,
              onPressed: _enCours ? null : _connecter,
            ),
            const SizedBox(height: 12),
            BoutonSecondaire(
              libelle: l.connexionCode,
              icone: Icons.pin_rounded,
              onPressed: _enCours ? null : () => _code(),
            ),
            if (_erreur == ErreurConnexion.horsLigne) ...[
              const SizedBox(height: 12),
              BoutonSecondaire(
                libelle: l.connexionExplorer,
                icone: Icons.wifi_off_rounded,
                couleur: Tokam.encre,
                onPressed: FournisseurEtat.lire(context).explorerHorsLigne,
              ),
            ],
            const SizedBox(height: 20),
            TextButton.icon(
              style: TextButton.styleFrom(
                minimumSize: const Size.fromHeight(Tokam.cibleTactile),
              ),
              onPressed: _enCours
                  ? null
                  : () => _code(initial: DepotCompte.codeDemonstration),
              icon: const Icon(Icons.science_rounded, size: 28),
              label: Text(
                l.connexionDemo,
                style: const TextStyle(fontSize: Tokam.texteSm),
              ),
            ),
            const SizedBox(height: 8),
            Text(
              l.connexionPremiere,
              textAlign: TextAlign.center,
              style: theme.textTheme.bodySmall,
            ),
          ],
        ),
      ),
    );
  }
}

/// Activation by code (relays without email). In demonstration the code is
/// pre-filled.
class EcranCode extends StatefulWidget {
  const EcranCode({this.codeInitial, super.key});

  final String? codeInitial;

  @override
  State<EcranCode> createState() => _EcranCodeState();
}

class _EcranCodeState extends State<EcranCode> {
  late final _code = TextEditingController(text: widget.codeInitial ?? '');
  bool _enCours = false;
  ErreurConnexion? _erreur;

  @override
  void dispose() {
    _code.dispose();
    super.dispose();
  }

  Future<void> _activer() async {
    if (_code.text.trim().length < 4) {
      setState(() => _erreur = ErreurConnexion.code);
      return;
    }
    setState(() {
      _enCours = true;
      _erreur = null;
    });
    final etat = FournisseurEtat.lire(context);
    final r = await etat.activerCode(_code.text);
    if (!mounted) return;
    if (r.reussie) {
      Navigator.of(context).popUntil((route) => route.isFirst);
      return;
    }
    setState(() {
      _enCours = false;
      _erreur = r.erreur;
    });
  }

  @override
  Widget build(BuildContext context) {
    final l = AppLocalizations.of(context);
    final theme = Theme.of(context);
    final demo = widget.codeInitial == DepotCompte.codeDemonstration;
    return Scaffold(
      appBar: AppBar(title: Text(l.codeTitre)),
      body: SafeArea(
        child: ListView(
          padding: const EdgeInsets.fromLTRB(24, 8, 24, 32),
          children: [
            Text(l.codeIntro, style: theme.textTheme.bodyLarge),
            const SizedBox(height: 20),
            TextField(
              key: const Key('code'),
              controller: _code,
              textCapitalization: TextCapitalization.characters,
              autocorrect: false,
              onSubmitted: (_) => _activer(),
              style: const TextStyle(
                fontSize: 26,
                letterSpacing: 3,
                fontWeight: FontWeight.w700,
              ),
              decoration: InputDecoration(
                labelText: l.codeChamp,
                prefixIcon: const Icon(Icons.pin_rounded),
              ),
            ),
            if (demo) ...[
              const SizedBox(height: 12),
              Carte(
                couleur: Tokam.safranPale,
                child: Row(
                  children: [
                    const Icon(Icons.science_rounded, color: Tokam.encre),
                    const SizedBox(width: 12),
                    Expanded(
                      child: Text(
                        l.codeDemoAide,
                        style: theme.textTheme.bodyMedium,
                      ),
                    ),
                  ],
                ),
              ),
            ],
            if (_erreur != null) ...[
              const SizedBox(height: 16),
              _Erreur(texte: messageErreur(l, _erreur!)),
            ],
            const SizedBox(height: 20),
            GrosBouton(
              libelle: _enCours ? l.connexionEnCours : l.codeValider,
              icone: Icons.check_circle_rounded,
              onPressed: _enCours ? null : _activer,
            ),
            if (_erreur == ErreurConnexion.horsLigne && demo) ...[
              const SizedBox(height: 12),
              BoutonSecondaire(
                libelle: l.connexionExplorer,
                icone: Icons.wifi_off_rounded,
                couleur: Tokam.encre,
                onPressed: () async {
                  final nav = Navigator.of(context);
                  await FournisseurEtat.lire(context).explorerHorsLigne();
                  nav.popUntil((route) => route.isFirst);
                },
              ),
            ],
          ],
        ),
      ),
    );
  }
}

class _Erreur extends StatelessWidget {
  const _Erreur({required this.texte});

  final String texte;

  @override
  Widget build(BuildContext context) {
    return Semantics(
      liveRegion: true,
      child: Carte(
        couleur: Tokam.briquePale,
        child: Row(
          children: [
            const Icon(Icons.error_rounded, color: Tokam.brique, size: 28),
            const SizedBox(width: 12),
            Expanded(
              child: Text(
                texte,
                style: Theme.of(context).textTheme.bodyLarge?.copyWith(
                  color: Tokam.brique,
                  fontWeight: FontWeight.w700,
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
