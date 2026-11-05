/// Supported languages. Mirrors `packages/core/src/langue.ts`.
///
/// `pcm` = Cameroonian Pidgin, `ybb` = Yemba.
enum Langue {
  fr('fr', 'Francais'),
  en('en', 'English'),
  pcm('pcm', 'Pidgin camerounais'),
  ybb('ybb', 'Yemba');

  const Langue(this.code, this.libelle);

  final String code;
  final String libelle;

  static Langue? parCode(String code) {
    for (final langue in Langue.values) {
      if (langue.code == code) return langue;
    }
    return null;
  }

  /// Whisper only covers French and Pidgin. Yemba flows must stay reachable
  /// through key menus and short keywords — never through speech recognition.
  bool get disposeDAsr => this == Langue.fr || this == Langue.pcm;
}
