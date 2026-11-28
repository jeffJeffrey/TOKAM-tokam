import 'package:flutter/material.dart';

import 'theme_tokam.dart';

/// TOKAM mark: the parent's speech bubble and the child's answering bubble.
///
/// Drawn rather than shipped as a bitmap — it stays sharp at any size, weighs
/// nothing in the APK, and the two-colour separation survives the 2-colour
/// printing the brand tokens are built around.
class LogoTokam extends StatelessWidget {
  const LogoTokam({
    this.hauteur = 64,
    this.monochrome,
    this.surFonce = false,
    super.key,
  });

  final double hauteur;

  /// On an indigo background: the parent's bubble turns paper, the child's
  /// stays saffron, and the separating stroke takes the background colour.
  final bool surFonce;

  /// When set, both bubbles are painted in this colour — for use on a dark bar.
  final Color? monochrome;

  @override
  Widget build(BuildContext context) {
    return Semantics(
      label: 'TOKAM',
      child: SizedBox(
        height: hauteur,
        width: hauteur * 128 / 104,
        child: CustomPaint(
          painter: _PeintreLogo(
            couleurParent:
                monochrome ?? (surFonce ? Tokam.papier : Tokam.indigo),
            couleurEnfant: monochrome ?? Tokam.safran,
            couleurTrait: monochrome != null
                ? Colors.transparent
                : (surFonce ? Tokam.indigo : Tokam.papier),
          ),
        ),
      ),
    );
  }
}

class _PeintreLogo extends CustomPainter {
  const _PeintreLogo({
    required this.couleurParent,
    required this.couleurEnfant,
    required this.couleurTrait,
  });

  final Color couleurParent;
  final Color couleurEnfant;
  final Color couleurTrait;

  /// Source viewBox of `brand/logo-tokam.svg`.
  static const Size _viewBox = Size(128, 104);

  @override
  void paint(Canvas canvas, Size size) {
    final echelle = size.width / _viewBox.width;
    canvas.save();
    canvas.scale(echelle);

    // Bulle du parent.
    canvas.drawRRect(
      RRect.fromRectAndRadius(
        const Rect.fromLTWH(6, 6, 82, 58),
        const Radius.circular(17),
      ),
      Paint()..color = couleurParent,
    );
    canvas.drawPath(
      Path()
        ..moveTo(46, 62)
        ..lineTo(26, 84)
        ..lineTo(30, 62)
        ..close(),
      Paint()..color = couleurParent,
    );

    // Bulle de l'enfant. Le trait clair garantit la separation des deux formes,
    // y compris en impression deux couleurs.
    final bulleEnfant = RRect.fromRectAndRadius(
      const Rect.fromLTWH(64, 44, 58, 42),
      const Radius.circular(15),
    );
    final queueEnfant = Path()
      ..moveTo(92, 84)
      ..lineTo(104, 99)
      ..lineTo(104, 84)
      ..close();

    if (couleurTrait != Colors.transparent) {
      final contour = Paint()
        ..color = couleurTrait
        ..style = PaintingStyle.stroke
        ..strokeWidth = 7
        ..strokeJoin = StrokeJoin.round;
      canvas.drawRRect(bulleEnfant, contour);
      canvas.drawPath(queueEnfant, contour);
    }

    canvas.drawRRect(bulleEnfant, Paint()..color = couleurEnfant);
    canvas.drawPath(queueEnfant, Paint()..color = couleurEnfant);

    canvas.restore();
  }

  @override
  bool shouldRepaint(_PeintreLogo ancien) =>
      ancien.couleurParent != couleurParent ||
      ancien.couleurEnfant != couleurEnfant ||
      ancien.couleurTrait != couleurTrait;
}
