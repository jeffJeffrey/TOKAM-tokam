import 'dart:convert';
import 'dart:math';

import 'package:crypto/crypto.dart';

import '../domain/hachage.dart';
import '../domain/paquet_sync.dart';
import 'base_locale.dart';

/// Device settings, stored in the local SQLite base next to the records.
class Reglages {
  Reglages(this._base);

  final BaseLocale _base;

  /// Default platform, overridable at build time
  /// (`--dart-define=TOKAM_URL_PLATEFORME=https://plateforme.tokam.app`).
  static const String urlApiParDefaut = String.fromEnvironment(
    'TOKAM_URL_PLATEFORME',
    defaultValue: 'https://tokam-plateforme.vercel.app',
  );

  static const String _appareilId = 'appareilId';
  static const String _relaisId = 'relaisId';
  static const String _commune = 'commune';
  static const String _urlApi = 'urlApi';
  static const String _demonstration = 'demonstration';
  static const String _langueInterface = 'langueInterface';
  static const String _groupeActif = 'groupeActif';
  static const String _cle = 'cleAppareil';
  static const String _profil = 'profilRelais';
  static const String _pin = 'pin';
  static const String _pinEchecs = 'pinEchecs';

  Future<String?> lire(String cle) async {
    final ligne = await (_base.select(
      _base.parametres,
    )..where((p) => p.cle.equals(cle))).getSingleOrNull();
    return ligne?.valeur;
  }

  Future<void> ecrire(String cle, String valeur) => _base
      .into(_base.parametres)
      .insertOnConflictUpdate(
        ParametresCompanion.insert(cle: cle, valeur: valeur),
      );

  Future<void> effacer(String cle) =>
      (_base.delete(_base.parametres)..where((p) => p.cle.equals(cle))).go();

  /// Random identifier generated at first launch. Identifies the device in the
  /// sync packets, never the person holding it.
  Future<String> appareilId() async {
    final existant = await lire(_appareilId);
    if (existant != null) return existant;
    final nouveau = nouvelUuid();
    await ecrire(_appareilId, nouveau);
    return nouveau;
  }

  /// Hash of the relay's phone number, or a device-derived placeholder until
  /// the relay enters it.
  Future<String> relaisId() async =>
      (await profil())?.relaisId ??
      await lire(_relaisId) ??
      'relais-${await appareilId()}';

  Future<void> definirRelais(String telephone) =>
      ecrire(_relaisId, HachageParent.prototype.hacher(telephone));

  Future<String> commune() async =>
      (await profil())?.commune ?? await lire(_commune) ?? 'Dschang';
  Future<void> definirCommune(String commune) => ecrire(_commune, commune);

  Future<String> urlApi() async => await lire(_urlApi) ?? urlApiParDefaut;

  Future<void> definirUrlApi(String url) {
    final propre = url.trim().replaceAll(RegExp(r'/+$'), '');
    return propre.isEmpty ? effacer(_urlApi) : ecrire(_urlApi, propre);
  }

  Future<bool> demonstrationActive() async => await lire(_demonstration) == '1';
  Future<void> definirDemonstration(bool active) =>
      active ? ecrire(_demonstration, '1') : effacer(_demonstration);

  Future<String?> langueInterface() => lire(_langueInterface);
  Future<void> definirLangueInterface(String code) =>
      ecrire(_langueInterface, code);

  Future<String?> groupeActif() => lire(_groupeActif);
  Future<void> definirGroupeActif(String id) => ecrire(_groupeActif, id);

  /* ------------------------------------------------------------- account */

  /// Device key issued by the platform at sign-in (Bearer). Kept in the app's
  /// private storage; the password itself is never stored.
  Future<String?> cleAppareil() => lire(_cle);

  Future<ProfilRelais?> profil() async {
    final brut = await lire(_profil);
    if (brut == null) return null;
    try {
      return ProfilRelais.depuisJson(jsonDecode(brut) as Map<String, dynamic>);
    } catch (_) {
      return null;
    }
  }

  Future<void> definirConnexion(String cle, ProfilRelais profil) async {
    await ecrire(_cle, cle);
    await ecrire(_profil, jsonEncode(profil.versJson()));
  }

  /// Forgets the account, the PIN and the device-level choices.
  Future<void> oublierConnexion() async {
    for (final cle in [
      _cle,
      _profil,
      _pin,
      _pinEchecs,
      _relaisId,
      _groupeActif,
      _demonstration,
    ]) {
      await effacer(cle);
    }
  }

  Future<void> oublierCleEtPin() async {
    for (final cle in [_cle, _pin, _pinEchecs]) {
      await effacer(cle);
    }
  }

  /* ----------------------------------------------------------------- PIN */

  Future<bool> pinDefini() async => await lire(_pin) != null;

  /// Salted, iterated SHA-256 of the 4-6 digit PIN. The PIN only guards a
  /// shared phone against the next person who picks it up.
  Future<void> definirPin(String pin) async {
    final sel = base64Url.encode(
      List<int>.generate(16, (_) => Random.secure().nextInt(256)),
    );
    await ecrire(_pin, '$sel:${_empreintePin(sel, pin)}');
    await effacer(_pinEchecs);
  }

  Future<bool> verifierPin(String pin) async {
    final stocke = await lire(_pin);
    if (stocke == null) return false;
    final i = stocke.indexOf(':');
    final ok =
        i > 0 &&
        _empreintePin(stocke.substring(0, i), pin) == stocke.substring(i + 1);
    if (ok) {
      await effacer(_pinEchecs);
    } else {
      await ecrire(_pinEchecs, '${await echecsPin() + 1}');
    }
    return ok;
  }

  Future<int> echecsPin() async =>
      int.tryParse(await lire(_pinEchecs) ?? '') ?? 0;

  static String _empreintePin(String sel, String pin) {
    List<int> octets = utf8.encode('$sel:$pin');
    for (var i = 0; i < 5000; i++) {
      octets = sha256.convert(octets).bytes;
    }
    return base64Url.encode(octets);
  }
}

/// What the platform says about the signed-in relay. No secret here.
class ProfilRelais {
  const ProfilRelais({
    required this.nom,
    required this.email,
    required this.commune,
    required this.region,
    required this.departement,
    required this.relaisId,
    required this.espace,
    required this.espaceNom,
    required this.demonstration,
  });

  final String nom;
  final String email;
  final String? commune;
  final String? region;
  final String? departement;
  final String? relaisId;
  final String espace;
  final String espaceNom;
  final bool demonstration;

  factory ProfilRelais.depuisJson(Map<String, dynamic> j) => ProfilRelais(
    nom: j['nom'] as String? ?? '',
    email: j['email'] as String? ?? '',
    commune: j['commune'] as String?,
    region: j['region'] as String?,
    departement: j['departement'] as String?,
    relaisId: j['relaisId'] as String?,
    espace: j['espace'] as String? ?? '',
    espaceNom: j['espaceNom'] as String? ?? '',
    demonstration: j['demonstration'] as bool? ?? false,
  );

  Map<String, dynamic> versJson() => {
    'nom': nom,
    'email': email,
    'commune': commune,
    'region': region,
    'departement': departement,
    'relaisId': relaisId,
    'espace': espace,
    'espaceNom': espaceNom,
    'demonstration': demonstration,
  };
}
