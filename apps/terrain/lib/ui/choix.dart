import 'package:flutter/material.dart';

import 'theme_tokam.dart';

/// One option of a [ChoixUnique]: a label and its icon.
class OptionChoix<T> {
  const OptionChoix(this.valeur, this.libelle, this.icone);

  final T valeur;
  final String libelle;
  final IconData icone;
}

/// Single choice as large tiles: 64 px, icon + label, the selection obvious
/// from colour *and* a check mark (never from colour alone).
class ChoixUnique<T> extends StatelessWidget {
  const ChoixUnique({
    required this.titre,
    required this.options,
    required this.valeur,
    required this.onChange,
    super.key,
  });

  final String titre;
  final List<OptionChoix<T>> options;
  final T? valeur;
  final ValueChanged<T> onChange;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(titre, style: theme.textTheme.titleMedium),
        const SizedBox(height: 8),
        Wrap(
          spacing: 8,
          runSpacing: 8,
          children: [
            for (final option in options)
              _Tuile(
                option: option,
                choisi: option.valeur == valeur,
                onTap: () => onChange(option.valeur),
              ),
          ],
        ),
      ],
    );
  }
}

class _Tuile<T> extends StatelessWidget {
  const _Tuile({
    required this.option,
    required this.choisi,
    required this.onTap,
  });

  final OptionChoix<T> option;
  final bool choisi;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return Semantics(
      selected: choisi,
      button: true,
      child: Material(
        color: choisi ? Tokam.indigo : Tokam.blanc,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(Tokam.rayon),
          side: BorderSide(
            color: choisi ? Tokam.indigo : Tokam.trame,
            width: 2,
          ),
        ),
        child: InkWell(
          onTap: onTap,
          borderRadius: BorderRadius.circular(Tokam.rayon),
          child: ConstrainedBox(
            constraints: const BoxConstraints(
              minHeight: Tokam.cibleTactile,
              minWidth: Tokam.cibleTactile,
            ),
            child: Padding(
              padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
              child: Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Icon(
                    choisi ? Icons.check_circle_rounded : option.icone,
                    color: choisi ? Tokam.safran : Tokam.indigo,
                    size: 28,
                  ),
                  const SizedBox(width: 8),
                  Flexible(
                    child: Text(
                      option.libelle,
                      style: Theme.of(context).textTheme.labelMedium?.copyWith(
                        color: choisi ? Tokam.papier : Tokam.encre,
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }
}
