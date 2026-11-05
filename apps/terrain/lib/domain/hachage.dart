import 'dart:convert';

import 'package:crypto/crypto.dart';

/// Turns a phone number into the only parent identifier the system ever stores.
///
/// The clear number never reaches the database, never reaches a log, and never
/// leaves the device. It exists just long enough to be typed and hashed.
///
/// The salt is per deployment: without it, hashing a 9-digit Cameroonian number
/// would be trivially reversible by brute force — the whole keyspace is under a
/// billion entries, minutes of work on a laptop. A hash without salt would be a
/// phone number with extra steps.
class HachageParent {
  const HachageParent(this._sel);

  final String _sel;

  /// Placeholder salt for the prototype. **Must be replaced before any real
  /// deployment**, by a secret provisioned per installation and never committed.
  static const HachageParent prototype = HachageParent(
    'TODO_SEL_DE_DEPLOIEMENT_a_remplacer_avant_tout_usage_reel',
  );

  String hacher(String numeroDeTelephone) {
    final normalise = normaliser(numeroDeTelephone);
    if (normalise.isEmpty) {
      throw ArgumentError('Numero de telephone vide.');
    }
    return sha256.convert(utf8.encode('$_sel:$normalise')).toString();
  }

  /// Keeps digits only, so that `+237 6 99 00 11 22`, `237699001122` and
  /// `699 00 11 22` land on the same parent. Cameroonian numbers are 9 digits;
  /// the 237 country code is dropped when present.
  static String normaliser(String saisie) {
    var chiffres = saisie.replaceAll(RegExp(r'\D'), '');
    if (chiffres.length == 12 && chiffres.startsWith('237')) {
      chiffres = chiffres.substring(3);
    }
    return chiffres;
  }

  /// A Cameroonian mobile number is 9 digits and starts with 6.
  static bool estPlausible(String saisie) {
    final chiffres = normaliser(saisie);
    return chiffres.length == 9 && chiffres.startsWith('6');
  }
}
