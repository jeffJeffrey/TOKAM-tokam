import 'package:flutter/material.dart';
import 'package:qr_flutter/qr_flutter.dart';

import '../../l10n/app_localizations.dart';
import '../composants.dart';
import '../theme_tokam.dart';

/// The sync packet as numbered QR codes, shown one at a time, full width, for
/// a supervisor's phone to scan. Works with no network at all.
class EcranQr extends StatefulWidget {
  const EcranQr({required this.codes, super.key});

  final List<String> codes;

  @override
  State<EcranQr> createState() => _EcranQrState();
}

class _EcranQrState extends State<EcranQr> {
  int _index = 0;

  @override
  Widget build(BuildContext context) {
    final l = AppLocalizations.of(context);
    final theme = Theme.of(context);
    final n = widget.codes.length;

    return Scaffold(
      appBar: AppBar(title: Text(l.envoiQrTitre)),
      bottomNavigationBar: SafeArea(
        child: Padding(
          padding: const EdgeInsets.fromLTRB(20, 8, 20, 12),
          child: n > 1
              ? GrosBouton(
                  libelle: l.envoiSuivant,
                  icone: Icons.arrow_forward_rounded,
                  onPressed: () => setState(() => _index = (_index + 1) % n),
                )
              : GrosBouton(
                  libelle: l.fermer,
                  icone: Icons.check_rounded,
                  onPressed: () => Navigator.of(context).maybePop(),
                ),
        ),
      ),
      body: SafeArea(
        child: ListView(
          padding: const EdgeInsets.all(20),
          children: [
            Text(
              l.envoiQrN(_index + 1, n),
              textAlign: TextAlign.center,
              style: theme.textTheme.headlineMedium,
            ),
            const SizedBox(height: 16),
            AnimatedSwitcher(
              duration: Tokam.animation,
              child: Container(
                key: ValueKey(_index),
                padding: const EdgeInsets.all(16),
                decoration: BoxDecoration(
                  color: Tokam.blanc,
                  borderRadius: BorderRadius.circular(Tokam.rayonCarte),
                  border: Border.all(color: Tokam.trame, width: 2),
                ),
                child: AspectRatio(
                  aspectRatio: 1,
                  child: QrImageView(
                    data: widget.codes[_index],
                    errorCorrectionLevel: QrErrorCorrectLevel.M,
                    eyeStyle: const QrEyeStyle(
                      eyeShape: QrEyeShape.square,
                      color: Tokam.encre,
                    ),
                    dataModuleStyle: const QrDataModuleStyle(
                      dataModuleShape: QrDataModuleShape.square,
                      color: Tokam.encre,
                    ),
                  ),
                ),
              ),
            ),
            const SizedBox(height: 16),
            if (n > 1)
              Center(
                child: Wrap(
                  spacing: 8,
                  children: [
                    for (var i = 0; i < n; i++)
                      AnimatedContainer(
                        duration: Tokam.animation,
                        width: i == _index ? 28 : 12,
                        height: 12,
                        decoration: BoxDecoration(
                          color: i == _index ? Tokam.safran : Tokam.trame,
                          borderRadius: BorderRadius.circular(6),
                        ),
                      ),
                  ],
                ),
              ),
            const SizedBox(height: 16),
            Text(
              l.envoiQrAide,
              textAlign: TextAlign.center,
              style: theme.textTheme.bodyMedium,
            ),
          ],
        ),
      ),
    );
  }
}
