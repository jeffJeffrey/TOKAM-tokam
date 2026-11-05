import 'package:flutter_test/flutter_test.dart';
import 'package:terrain/domain/hachage.dart';

void main() {
  const hachage = HachageParent('sel-de-test');

  group('normalisation du numero', () {
    test('reconnait le meme parent quelle que soit la forme saisie', () {
      final formes = [
        '699001122',
        '699 00 11 22',
        '+237 699 00 11 22',
        '237699001122',
      ];
      final haches = formes.map(hachage.hacher).toSet();
      expect(haches, hasLength(1));
    });

    test('distingue deux parents differents', () {
      expect(hachage.hacher('699001122'), isNot(hachage.hacher('699001123')));
    });

    test('rend un hache de 64 caracteres, comme le schema l attend', () {
      expect(hachage.hacher('699001122'), hasLength(64));
    });

    test('ne rend jamais le numero en clair', () {
      final hache = hachage.hacher('699001122');
      expect(hache.contains('699001122'), isFalse);
    });

    test('refuse une saisie vide', () {
      expect(() => hachage.hacher('   '), throwsArgumentError);
    });
  });

  group('sel', () {
    test('deux deploiements ne produisent pas le meme hache', () {
      // Sans cela, un hache circulant entre deux installations resterait
      // rattachable au meme parent.
      const autre = HachageParent('autre-sel');
      expect(hachage.hacher('699001122'), isNot(autre.hacher('699001122')));
    });
  });

  group('plausibilite', () {
    test('accepte un mobile camerounais a 9 chiffres commencant par 6', () {
      expect(HachageParent.estPlausible('699001122'), isTrue);
      expect(HachageParent.estPlausible('+237 677 88 99 00'), isTrue);
    });

    test('refuse un numero trop court ou mal forme', () {
      expect(HachageParent.estPlausible('6990011'), isFalse);
      expect(HachageParent.estPlausible('299001122'), isFalse);
    });
  });
}
