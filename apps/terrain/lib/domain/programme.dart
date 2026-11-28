import 'module.dart';

/// One step of the national cycle, as listed in the MINPROFF guide's table of
/// contents (docs/01-PROGRAMME-PARENTALITE-POSITIVE.md).
///
/// The title here is the table-of-contents title only. Everything a relay reads
/// out during a session comes from the transcribed module file; when that file
/// is not in the APK yet, the catalogue says so instead of filling the gap
/// (ADR 0002).
class EtapeProgramme {
  const EtapeProgramme(this.numero, this.titreSommaire);

  final num numero;
  final String titreSommaire;

  String get code => codeModule(numero);
}

/// The cycle a parent follows, in order. Numbering follows the sync contract:
/// modules 1 to 10, and 11 for the closing module. The guide's other sessions
/// (0, the introduction; 4.5, part 2 of module 4) are in the course space but
/// outside the contract's 1-11 numbering until the platform accepts them.
abstract final class Programme {
  static const List<EtapeProgramme> cycle = [
    EtapeProgramme(1, "La perception de l'enfance"),
    EtapeProgramme(
      2,
      "Rôle des familles et des communautés dans le bien-être et la protection de l'enfant",
    ),
    EtapeProgramme(
      3,
      "Développement de l'enfant et pratiques parentales appropriées",
    ),
    EtapeProgramme(4, 'Les 1000 premiers jours — partie 1'),
    EtapeProgramme(
      5,
      "Planification des ressources et priorisation des besoins de l'enfant",
    ),
    EtapeProgramme(6, 'Prendre soin de soi pour prendre soin des autres'),
    EtapeProgramme(7, 'Communiquer avec les enfants selon leur âge'),
    EtapeProgramme(8, 'Discipline positive'),
    EtapeProgramme(9, 'Pratiques néfastes contre les enfants'),
    EtapeProgramme(
      10,
      "Accompagner son enfant face aux défis de l'adolescence",
    ),
    EtapeProgramme(numeroModuleDeFin, 'Module de fin : engagement'),
  ];

  static List<num> get numeros => [for (final etape in cycle) etape.numero];

  /// The sync contract v1 only knows whole modules 1 to 11.
  static bool estSynchronisable(num numero) =>
      numero == numero.roundToDouble() && numero >= 1 && numero <= 11;

  static EtapeProgramme? etape(num numero) {
    for (final etape in cycle) {
      if (etape.numero == numero) return etape;
    }
    return null;
  }
}
