/// Content sourcing marker. Mirrors `packages/core/src/marqueurs.ts`.
///
/// Every user-facing string comes from the official MINPROFF guide. Where the
/// official wording is not transcribed yet, the field carries this marker. The
/// app shows such fields as an explicit warning rather than as facilitation
/// text: a relay must never read invented content to a group of parents.
const String marqueurTodo = 'TODO_CONTENU_MINPROFF';

bool estATranscrire(String? valeur) =>
    valeur != null && valeur.startsWith(marqueurTodo);

/// Strips the marker to keep only the extraction instruction, for the
/// facilitator-facing warning banner.
String consigneDExtraction(String valeur) {
  if (!estATranscrire(valeur)) return valeur;
  final reste = valeur.substring(marqueurTodo.length);
  return reste.replaceFirst(RegExp(r'^\s*[—-]\s*'), '').trim();
}
