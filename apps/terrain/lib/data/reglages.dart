import '../domain/hachage.dart';
import '../domain/paquet_sync.dart';
import 'base_locale.dart';

/// Device settings, stored in the local SQLite base next to the records.
class Reglages {
  Reglages(this._base);

  final BaseLocale _base;

  /// Default platform. Configurable on the sync screen: the relay's supervisor
  /// may run another instance.
  static const String urlApiParDefaut = 'https://tokam-plateforme.vercel.app';

  static const String _appareilId = 'appareilId';
  static const String _relaisId = 'relaisId';
  static const String _commune = 'commune';
  static const String _urlApi = 'urlApi';
  static const String _demonstration = 'demonstration';
  static const String _langueInterface = 'langueInterface';
  static const String _groupeActif = 'groupeActif';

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
      await lire(_relaisId) ?? 'relais-${await appareilId()}';

  Future<void> definirRelais(String telephone) =>
      ecrire(_relaisId, HachageParent.prototype.hacher(telephone));

  Future<String> commune() async => await lire(_commune) ?? 'Dschang';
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
}
