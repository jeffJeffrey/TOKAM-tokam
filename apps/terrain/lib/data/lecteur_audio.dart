import 'package:just_audio/just_audio.dart';

/// Plays the human recordings of the corpus, from local files only.
///
/// Every path it accepts is an asset or a file inside the downloaded language
/// pack. There is no streaming URL and no text-to-speech anywhere in this class,
/// by design: what a parent hears was recorded by a person and validated by the
/// MINPROFF. See docs/adr/0002.
class LecteurAudio {
  LecteurAudio({AudioPlayer? lecteur}) : _fourni = lecteur;

  final AudioPlayer? _fourni;
  AudioPlayer? _instance;

  /// Built on first use, not on construction: creating a player touches a
  /// platform channel, which is unavailable in widget tests and can fail on a
  /// device with no working audio backend.
  AudioPlayer get _lecteur => _instance ??= _fourni ?? AudioPlayer();

  /// Loads and plays a corpus segment. Returns `false` when the segment is not
  /// in the pack yet — the caller shows "enregistrement pas encore disponible"
  /// rather than failing the whole session.
  /// Beyond this, the segment is treated as unavailable. A relay standing in
  /// front of twenty parents cannot be left waiting on a stalled audio backend.
  static const Duration delaiDeGarde = Duration(seconds: 5);

  Future<bool> jouerSegment(String identifiantSegment) async {
    try {
      await _lecteur
          .setAsset('assets/audio/$identifiantSegment.opus')
          .timeout(delaiDeGarde);
      await _lecteur.play().timeout(delaiDeGarde);
      return true;
    } catch (_) {
      return false;
    }
  }

  Future<void> pause() async => _instance?.pause();
  Future<void> arreter() async => _instance?.stop();
  Future<void> dispose() async => _instance?.dispose();
}
