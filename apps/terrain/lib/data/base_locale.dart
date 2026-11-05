import 'dart:io';

import 'package:drift/drift.dart';
import 'package:drift/native.dart';
import 'package:path/path.dart' as p;
import 'package:path_provider/path_provider.dart';

part 'base_locale.g.dart';

/// Local store for everything the facilitator writes during a session.
///
/// Offline-first is not a fallback here: writes land in SQLite and stay there
/// until a sync eventually happens. Nothing in this file talks to a network.
///
/// Protection rules baked into the schema (see CLAUDE.md, "Donnees et
/// protection"): a participant is a salted hash of a phone number, a commune, a
/// child age bracket and a language. There is no name column, no photo column,
/// and nothing identifying a child — not because we choose not to fill them,
/// but because they do not exist.

@DataClassName('ParticipantLigne')
class Participants extends Table {
  /// SHA-256 of the phone number, salted per deployment. Never the number.
  TextColumn get telephoneHache => text().withLength(min: 64, max: 64)();
  TextColumn get commune => text()();
  TextColumn get trancheAgeEnfant => text()();
  TextColumn get langue => text()();

  @override
  Set<Column> get primaryKey => {telephoneHache};
}

@DataClassName('SessionLigne')
class Sessions extends Table {
  TextColumn get id => text()();
  RealColumn get moduleNumero => real()();
  TextColumn get facilitateurRef => text()();
  TextColumn get date => text()();

  /// Facilitator's signature, captured at the end of the session. The guide
  /// requires it on both the attendance sheet and the fidelity control.
  TextColumn get signatureFacilitateur => text().nullable()();
  TextColumn get horodatageLocal => text()();

  @override
  Set<Column> get primaryKey => {id};
}

@DataClassName('PresenceLigne')
class Presences extends Table {
  TextColumn get sessionId => text().references(Sessions, #id)();
  TextColumn get telephoneHache =>
      text().references(Participants, #telephoneHache)();
  BoolColumn get present => boolean()();

  /// Local write timestamp. Drives last-write-wins on delta sync.
  TextColumn get horodatageLocal => text()();

  @override
  Set<Column> get primaryKey => {sessionId, telephoneHache};
}

@DataClassName('FideliteLigne')
class LignesFidelite extends Table {
  TextColumn get sessionId => text().references(Sessions, #id)();
  IntColumn get sequenceOrdre => integer()();
  BoolColumn get realisee => boolean()();
  IntColumn get dureeReelleMinutes => integer().nullable()();
  TextColumn get commentaire => text().nullable()();

  @override
  Set<Column> get primaryKey => {sessionId, sequenceOrdre};
}

@DataClassName('CertificatLigne')
class Certificats extends Table {
  TextColumn get id => text()();
  TextColumn get telephoneHache =>
      text().references(Participants, #telephoneHache)();

  /// Modules of the cycle, comma-separated. All of them were attended, or the
  /// certificate would not exist: the rule is enforced before insertion.
  TextColumn get modulesSuivis => text()();
  TextColumn get dateDelivrance => text()();
  TextColumn get facilitateurRef => text()();

  @override
  Set<Column> get primaryKey => {id};
}

@DriftDatabase(
  tables: [Participants, Sessions, Presences, LignesFidelite, Certificats],
)
class BaseLocale extends _$BaseLocale {
  BaseLocale() : super(_ouvrir());

  /// In-memory database, for tests.
  BaseLocale.enMemoire() : super(NativeDatabase.memory());

  @override
  int get schemaVersion => 1;

  static QueryExecutor _ouvrir() {
    return LazyDatabase(() async {
      final dossier = await getApplicationDocumentsDirectory();
      return NativeDatabase.createInBackground(
        File(p.join(dossier.path, 'tokam.sqlite')),
      );
    });
  }
}
