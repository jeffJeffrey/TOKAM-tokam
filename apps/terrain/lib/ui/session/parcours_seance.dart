import 'package:flutter/material.dart';

import '../../app/etat_app.dart';
import '../../domain/langue.dart';
import '../../domain/module.dart';
import '../../domain/paquet_sync.dart';
import '../presences/ecran_presences.dart';
import 'ecran_fin_session.dart';
import 'ecran_sequence.dart';
import 'vue_modele_session.dart';

/// Full run of one session: attendance sheet, the module minute by minute,
/// then signature, certificates and the outgoing queue.
///
/// An open session of the same module for the same group is continued rather
/// than duplicated: a relay whose phone died mid-session picks up where the
/// attendance sheet was.
Future<void> lancerSeance(
  BuildContext context, {
  required Module module,
  Langue? langue,
}) async {
  final etat = FournisseurEtat.lire(context);
  final groupe = etat.groupe;
  if (groupe == null) return;

  final ouverte = await etat.depot.sessionOuverte(groupe.id, module.numero);
  final sessionId = ouverte?.id ?? nouvelUuid();
  await etat.depot.ouvrirSession(
    id: sessionId,
    moduleNumero: module.numero.toDouble(),
    facilitateurRef: await etat.reglages.relaisId(),
    date: DateTime.now(),
    groupeId: groupe.id,
  );
  if (!context.mounted) return;

  final langueDuGroupe = langue ?? Langue.parCode(groupe.langue) ?? Langue.fr;
  final vueModele = VueModeleSession(module: module);

  await Navigator.of(context).push(
    MaterialPageRoute<void>(
      builder: (contextePresences) => EcranPresences(
        sessionId: sessionId,
        groupeId: groupe.id,
        commune: groupe.commune,
        module: module,
        onTermine: () {
          Navigator.of(contextePresences).pushReplacement(
            MaterialPageRoute<void>(
              builder: (contexteSequence) => EcranSequence(
                vueModele: vueModele,
                langue: langueDuGroupe,
                onSessionTerminee: () {
                  Navigator.of(contexteSequence).pushReplacement(
                    MaterialPageRoute<void>(
                      builder: (_) => EcranFinSession(
                        vueModele: vueModele,
                        sessionId: sessionId,
                        modulesDuCycle: etat.cycle,
                      ),
                    ),
                  );
                },
              ),
            ),
          );
        },
      ),
    ),
  );

  // The push future resolves as soon as the attendance route is replaced, not
  // at the end of the session: the view model is disposed by the end screen.
  await etat.rafraichir();
}
