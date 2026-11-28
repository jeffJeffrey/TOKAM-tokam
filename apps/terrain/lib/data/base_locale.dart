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

@DataClassName('GroupeLigne')
class Groupes extends Table {
  TextColumn get id => text()();
  TextColumn get nom => text()();
  TextColumn get langue => text()();
  TextColumn get commune => text()();
  TextColumn get creeLe => text()();

  /// Seeded by the demonstration data set, and labelled as such on screen.
  BoolColumn get demonstration =>
      boolean().withDefault(const Constant(false))();

  @override
  Set<Column> get primaryKey => {id};
}

@DataClassName('ParticipantLigne')
class Participants extends Table {
  /// SHA-256 of the phone number, salted per deployment. Never the number.
  TextColumn get telephoneHache => text().withLength(min: 64, max: 64)();
  TextColumn get groupeId => text().nullable()();
  TextColumn get commune => text()();

  /// One of the sync contract brackets: 0-2, 3-5, 6-11, 12-17. Never an age.
  TextColumn get trancheAgeEnfant => text()();
  TextColumn get langue => text()();

  /// `F`, `M`, or null when not declared.
  TextColumn get sexe => text().nullable()();

  /// mere, pere, grand_parent, tuteur, autre.
  TextColumn get role => text().withDefault(const Constant('autre'))();

  /// Self-declared, parent or child, without any detail.
  BoolColumn get handicapDeclare => boolean().nullable()();
  TextColumn get inscritLe => text().withDefault(const Constant(''))();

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

  TextColumn get groupeId => text().nullable()();
  TextColumn get debut => text().nullable()();
  TextColumn get fin => text().nullable()();
  IntColumn get dureeMinutes => integer().nullable()();
  IntColumn get sequencesPrevues => integer().nullable()();
  IntColumn get sequencesRealisees => integer().nullable()();
  RealColumn get fidelite => real().nullable()();
  BoolColumn get devoirRevu => boolean().nullable()();
  IntColumn get evaluationQuestions => integer().nullable()();
  RealColumn get evaluationMoyenne => real().nullable()();

  /// Audio segments played during the session, comma-separated.
  TextColumn get audioJoue => text().withDefault(const Constant(''))();

  /// Signed and closed: the session joins the outgoing sync queue.
  BoolColumn get cloturee => boolean().withDefault(const Constant(false))();

  /// Set when the platform acknowledged the session. Null = waiting to be sent.
  TextColumn get envoyeeLe => text().nullable()();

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

/// Protection alert raised by the relay. It records that a human was alerted;
/// it never triggers an automatic answer (see CLAUDE.md).
@DataClassName('AlerteLigne')
class Alertes extends Table {
  TextColumn get id => text()();
  TextColumn get groupeId => text().nullable()();
  TextColumn get leve => text()();
  TextColumn get niveau => text()();
  TextColumn get commune => text()();
  TextColumn get transmiseA => text()();
  TextColumn get statut => text()();
  IntColumn get delaiPriseEnChargeHeures => integer().nullable()();
  TextColumn get envoyeeLe => text().nullable()();

  @override
  Set<Column> get primaryKey => {id};
}

/// Device settings: device id, relay hash, platform URL, demo flag.
@DataClassName('ParametreLigne')
class Parametres extends Table {
  TextColumn get cle => text()();
  TextColumn get valeur => text()();

  @override
  Set<Column> get primaryKey => {cle};
}

/// History of send attempts, shown on the sync screen.
@DataClassName('EnvoiLigne')
class JournalEnvois extends Table {
  IntColumn get id => integer().autoIncrement()();
  TextColumn get le => text()();

  /// succes, echec, fichier, qr.
  TextColumn get canal => text()();
  BoolColumn get reussi => boolean()();
  IntColumn get seances => integer()();
  TextColumn get detail => text().withDefault(const Constant(''))();
}

@DriftDatabase(
  tables: [
    Groupes,
    Participants,
    Sessions,
    Presences,
    LignesFidelite,
    Certificats,
    Alertes,
    Parametres,
    JournalEnvois,
  ],
)
class BaseLocale extends _$BaseLocale {
  BaseLocale() : super(_ouvrir());

  /// In-memory database, for tests.
  BaseLocale.enMemoire() : super(NativeDatabase.memory());

  @override
  int get schemaVersion => 2;

  /// Version 1 only ever held prototype and demonstration records: it is
  /// rebuilt rather than migrated column by column.
  @override
  MigrationStrategy get migration => MigrationStrategy(
    onCreate: (m) => m.createAll(),
    onUpgrade: (m, from, to) async {
      if (from < 2) {
        for (final table in allTables.toList().reversed) {
          await m.deleteTable(table.actualTableName);
        }
        await m.createAll();
      }
    },
  );

  static QueryExecutor _ouvrir() {
    return LazyDatabase(() async {
      final dossier = await getApplicationDocumentsDirectory();
      return NativeDatabase.createInBackground(
        File(p.join(dossier.path, 'tokam.sqlite')),
      );
    });
  }
}
