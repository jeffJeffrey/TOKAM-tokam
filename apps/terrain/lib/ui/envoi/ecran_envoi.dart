import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import '../../app/etat_app.dart';
import '../../data/base_locale.dart';
import '../../data/depot_sync.dart';
import '../../l10n/app_localizations.dart';
import '../composants.dart';
import '../libelles.dart';
import '../theme_tokam.dart';
import 'ecran_qr.dart';

/// Outgoing queue: what waits, one button to send, and the no-network
/// fallbacks (file, QR code). Nothing here is required to run a session.
class EcranEnvoi extends StatefulWidget {
  const EcranEnvoi({super.key});

  static const MethodChannel canalPartage = MethodChannel(
    'cm.tokam.terrain/partage',
  );

  @override
  State<EcranEnvoi> createState() => _EcranEnvoiState();
}

class _EcranEnvoiState extends State<EcranEnvoi> {
  List<EnvoiLigne> _journal = const [];
  int _alertes = 0;
  String? _message;
  final _url = TextEditingController();

  @override
  void initState() {
    super.initState();
    _recharger();
  }

  @override
  void dispose() {
    _url.dispose();
    super.dispose();
  }

  Future<void> _recharger() async {
    final etat = FournisseurEtat.lire(context);
    final journal = await etat.sync.journal();
    final alertes = (await etat.sync.alertesEnAttente()).length;
    final url = await etat.reglages.urlApi();
    if (!mounted) return;
    setState(() {
      _journal = journal;
      _alertes = alertes;
      if (_url.text.isEmpty) _url.text = url;
    });
  }

  Future<void> _envoyer() async {
    final etat = FournisseurEtat.lire(context);
    final l = AppLocalizations.of(context);
    final r = await etat.envoyerSiPossible(manuel: true);
    if (!mounted) return;
    setState(() {
      _message = switch (r?.issue) {
        IssueEnvoi.envoye => l.envoiReussi(r!.seances),
        IssueEnvoi.rienAEnvoyer => l.envoiRien,
        IssueEnvoi.horsLigne => l.envoiHorsLigne,
        IssueEnvoi.refuse => l.envoiRefuse(r!.detail),
        IssueEnvoi.nonConnecte => l.envoiNonConnecte,
        IssueEnvoi.cleRefusee => l.envoiCleRefusee,
        IssueEnvoi.compteDesactive => l.envoiCompteDesactive,
        null => null,
      };
    });
    await _recharger();
  }

  Future<void> _fichier() async {
    final etat = FournisseurEtat.lire(context);
    final l = AppLocalizations.of(context);
    final File fichier = await etat.sync.exporterFichier();
    try {
      await EcranEnvoi.canalPartage.invokeMethod<bool>('partagerFichier', {
        'chemin': fichier.path,
        'titre': l.appTitre,
      });
    } catch (_) {
      // No share sheet (tests, desktop): the file still exists on the device.
    }
    if (!mounted) return;
    setState(() => _message = l.envoiFichierFait(fichier.path.split('/').last));
    await _recharger();
  }

  Future<void> _qr() async {
    final etat = FournisseurEtat.lire(context);
    final codes = await etat.sync.codesQr();
    if (!mounted) return;
    await Navigator.of(
      context,
    ).push(MaterialPageRoute<void>(builder: (_) => EcranQr(codes: codes)));
    await _recharger();
  }

  @override
  Widget build(BuildContext context) {
    final l = AppLocalizations.of(context);
    final etat = FournisseurEtat.de(context);
    final theme = Theme.of(context);
    final attente = etat.enAttente;

    return Scaffold(
      appBar: AppBar(title: Text(l.envoiTitre)),
      body: SafeArea(
        child: RefreshIndicator(
          onRefresh: _recharger,
          child: ListView(
            padding: const EdgeInsets.fromLTRB(20, 0, 20, 32),
            children: [
              AnimatedContainer(
                duration: Tokam.animation,
                padding: const EdgeInsets.all(20),
                decoration: BoxDecoration(
                  color: attente > 0 ? Tokam.safranPale : Tokam.feuillePale,
                  borderRadius: BorderRadius.circular(Tokam.rayonCarte),
                ),
                child: Column(
                  children: [
                    Icon(
                      attente > 0
                          ? Icons.cloud_upload_rounded
                          : Icons.cloud_done_rounded,
                      size: 64,
                      color: attente > 0 ? Tokam.encre : Tokam.feuille,
                    ),
                    const SizedBox(height: 8),
                    Text(
                      attente > 0 ? l.syncEnAttente(attente) : l.syncAJour,
                      textAlign: TextAlign.center,
                      style: theme.textTheme.headlineMedium,
                    ),
                    if (_alertes > 0)
                      Text(
                        l.envoiAlertesAttente(_alertes),
                        style: theme.textTheme.bodyMedium,
                      ),
                    const SizedBox(height: 8),
                    Text(
                      l.envoiAuto,
                      textAlign: TextAlign.center,
                      style: theme.textTheme.bodySmall,
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 16),
              GrosBouton(
                libelle: etat.envoiEnCours ? l.envoiEnCours : l.envoiMaintenant,
                icone: Icons.send_rounded,
                onPressed: etat.envoiEnCours ? null : _envoyer,
              ),
              if (etat.envoiEnCours) ...[
                const SizedBox(height: 12),
                const LinearProgressIndicator(minHeight: 6),
              ],
              AnimatedSwitcher(
                duration: Tokam.animation,
                child: _message == null
                    ? const SizedBox.shrink()
                    : Padding(
                        key: ValueKey(_message),
                        padding: const EdgeInsets.only(top: 12),
                        child: Text(
                          _message!,
                          style: theme.textTheme.bodyMedium,
                        ),
                      ),
              ),
              const SizedBox(height: 24),
              Carte(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    TitreSection(
                      texte: l.envoiSansReseau,
                      icone: Icons.signal_cellular_off_rounded,
                      couleur: Tokam.brique,
                    ),
                    BoutonSecondaire(
                      libelle: l.envoiFichier,
                      icone: Icons.share_rounded,
                      onPressed: _fichier,
                    ),
                    const SizedBox(height: 12),
                    BoutonSecondaire(
                      libelle: l.envoiQr,
                      icone: Icons.qr_code_2_rounded,
                      onPressed: _qr,
                    ),
                    const SizedBox(height: 12),
                    Text(l.envoiIdempotent, style: theme.textTheme.bodySmall),
                  ],
                ),
              ),
              const SizedBox(height: 16),
              if (_journal.isNotEmpty)
                Carte(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      TitreSection(
                        texte: l.envoiJournal,
                        icone: Icons.history_rounded,
                      ),
                      for (final j in _journal.take(5)) _LigneJournal(ligne: j),
                    ],
                  ),
                ),
              const SizedBox(height: 16),
              TextField(
                controller: _url,
                keyboardType: TextInputType.url,
                style: const TextStyle(fontSize: Tokam.texteSm),
                decoration: InputDecoration(
                  labelText: l.envoiAdresse,
                  prefixIcon: const Icon(Icons.dns_rounded),
                  suffixIcon: IconButton(
                    tooltip: l.enregistrer,
                    icon: const Icon(Icons.save_rounded),
                    onPressed: () async {
                      await etat.reglages.definirUrlApi(_url.text);
                      if (context.mounted) FocusScope.of(context).unfocus();
                    },
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _LigneJournal extends StatelessWidget {
  const _LigneJournal({required this.ligne});

  final EnvoiLigne ligne;

  @override
  Widget build(BuildContext context) {
    final l = AppLocalizations.of(context);
    final (icone, canal) = switch (ligne.canal) {
      'fichier' => (Icons.share_rounded, l.canalFichier),
      'qr' => (Icons.qr_code_2_rounded, l.canalQr),
      _ => (Icons.wifi_rounded, l.canalReseau),
    };
    final date = DateTime.tryParse(ligne.le);
    return Padding(
      padding: const EdgeInsets.only(bottom: 8),
      child: Row(
        children: [
          Icon(
            ligne.reussi ? Icons.check_circle_rounded : Icons.cancel_rounded,
            color: ligne.reussi ? Tokam.feuille : Tokam.brique,
            size: 26,
          ),
          const SizedBox(width: 8),
          Icon(icone, size: 24, color: Tokam.indigo),
          const SizedBox(width: 8),
          Expanded(
            child: Text(
              '$canal · ${date == null ? '' : dateCourte(date)} · ${l.journalSeances(ligne.seances)}',
              style: Theme.of(context).textTheme.bodySmall,
            ),
          ),
        ],
      ),
    );
  }
}
