import 'depot_session.dart';
import '../domain/hachage.dart';

/// Demonstration data set.
///
/// The certificate rule only becomes visible when a cycle has more than one
/// session: with a single module, every parent present is eligible and the
/// refusal — the interesting half of the rule — never shows.
///
/// This seeds one past session (module 7) so that, during the module 8 session,
/// a parent who attended both gets a certificate while a parent who missed
/// module 7 does not. It writes nothing a real session would not write.
///
/// Clearly separated from production paths and triggered explicitly by the
/// facilitator: it must never run by itself on a device in the field.
class JeuDeDemonstration {
  const JeuDeDemonstration(this._depot);

  final DepotSession _depot;

  /// The cycle used for the demo. Two modules is the minimum that shows both
  /// outcomes; a real deployment declares the twelve sessions of the programme.
  static const List<num> cycle = [7, 8];

  static const String _facilitateurRef = 'facilitateur-demonstration';

  /// Registers two parents and holds a past module 7 session that only the
  /// first attended.
  Future<void> installer() async {
    final premier = HachageParent.prototype.hacher('699001122');
    final second = HachageParent.prototype.hacher('677889900');

    for (final (telephone, commune) in [
      (premier, 'Dschang'),
      (second, 'Dschang'),
    ]) {
      await _depot.enregistrerParticipant(
        telephoneHache: telephone,
        commune: commune,
        trancheAgeEnfant: '6-9',
        langue: 'ybb',
      );
    }

    final laSemainePassee = DateTime.now().subtract(const Duration(days: 7));
    const sessionPassee = 'm7-demonstration';

    await _depot.ouvrirSession(
      id: sessionPassee,
      moduleNumero: 7,
      facilitateurRef: _facilitateurRef,
      date: laSemainePassee,
    );
    await _depot.marquerPresence(
      sessionId: sessionPassee,
      telephoneHache: premier,
      present: true,
      horodatage: laSemainePassee,
    );
    // Le second parent etait absent au module 7 : c'est ce qui lui vaudra un
    // refus de certificat a la fin du module 8.
    await _depot.marquerPresence(
      sessionId: sessionPassee,
      telephoneHache: second,
      present: false,
      horodatage: laSemainePassee,
    );
    await _depot.signerSession(sessionPassee, 'Seance de demonstration');
  }
}
