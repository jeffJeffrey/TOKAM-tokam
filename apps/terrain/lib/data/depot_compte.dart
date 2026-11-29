import 'dart:convert';

import 'base_locale.dart';
import 'depot_sync.dart';
import 'reglages.dart';

/// Why a sign-in failed, mapped from the platform's stable error codes.
enum ErreurConnexion {
  identifiants,
  limite,
  desactive,
  role,
  code,
  horsLigne,
  serveur,
}

class ResultatConnexion {
  const ResultatConnexion.reussie(this.profil) : erreur = null;
  const ResultatConnexion.echec(this.erreur) : profil = null;

  final ProfilRelais? profil;
  final ErreurConnexion? erreur;

  bool get reussie => profil != null;
}

/// The relay's account on this device: sign-in (account or activation code),
/// sign-out and the purge of parent data. The only other network path of the
/// app besides the sync queue — and it is only used when the relay asks.
class DepotCompte {
  DepotCompte(this._base, this._reglages, this._transport);

  final BaseLocale _base;
  final Reglages _reglages;
  final TransportSync _transport;

  /// Activation code of the demonstration workspace, reusable on any device.
  static const String codeDemonstration = 'TOKAM-DEMO';

  Future<ResultatConnexion> connecter(String identifiant, String motDePasse) =>
      _obtenirCle('/api/appareils/connexion', {
        'identifiant': identifiant.trim(),
        'motDePasse': motDePasse,
      });

  Future<ResultatConnexion> activer(String code) =>
      _obtenirCle('/api/appareils/activer', {'code': code.trim()});

  Future<ResultatConnexion> _obtenirCle(
    String chemin,
    Map<String, String> corps,
  ) async {
    final url = Uri.parse('${await _reglages.urlApi()}$chemin');
    final ({int statut, String corps}) reponse;
    try {
      reponse = await _transport.poster(
        url,
        jsonEncode({...corps, 'appareilId': await _reglages.appareilId()}),
      );
    } catch (_) {
      return const ResultatConnexion.echec(ErreurConnexion.horsLigne);
    }
    Map<String, dynamic> json;
    try {
      json = jsonDecode(reponse.corps) as Map<String, dynamic>;
    } catch (_) {
      return const ResultatConnexion.echec(ErreurConnexion.serveur);
    }
    if (reponse.statut != 200) {
      return ResultatConnexion.echec(switch (json['erreur']) {
        'identifiants' || 'invalide' => ErreurConnexion.identifiants,
        'limite' => ErreurConnexion.limite,
        'desactive' => ErreurConnexion.desactive,
        'role' => ErreurConnexion.role,
        'code' => ErreurConnexion.code,
        _ => ErreurConnexion.serveur,
      });
    }
    final cle = json['cle'];
    final profil = json['profil'];
    if (cle is! String || profil is! Map<String, dynamic>) {
      return const ResultatConnexion.echec(ErreurConnexion.serveur);
    }
    final nouveau = ProfilRelais.depuisJson(profil);
    // Another relay signs in on this phone: the previous one's parents leave.
    final precedent = await _reglages.profil();
    final demoLocale = await _reglages.demonstrationActive();
    if ((precedent != null && precedent.relaisId != nouveau.relaisId) ||
        (demoLocale && !nouveau.demonstration)) {
      await purgerDonneesParents();
      await _reglages.oublierConnexion();
    }
    await _reglages.definirConnexion(cle, nouveau);
    return ResultatConnexion.reussie(nouveau);
  }

  /// Revokes the key on the platform when the network allows it; never blocks.
  Future<void> revoquerCle() async {
    final cle = await _reglages.cleAppareil();
    if (cle == null) return;
    try {
      await _transport.supprimer(
        Uri.parse('${await _reglages.urlApi()}/api/appareils/moi'),
        cle: cle,
      );
    } catch (_) {
      // Offline: the supervisor can still revoke the device from the platform.
    }
  }

  /// Shared phones keep no parent data once the relay has signed out.
  Future<void> purgerDonneesParents() async {
    await _base.transaction(() async {
      await _base.delete(_base.presences).go();
      await _base.delete(_base.lignesFidelite).go();
      await _base.delete(_base.certificats).go();
      await _base.delete(_base.participants).go();
      await _base.delete(_base.sessions).go();
      await _base.delete(_base.alertes).go();
      await _base.delete(_base.groupes).go();
      await _base.delete(_base.journalEnvois).go();
    });
  }
}
