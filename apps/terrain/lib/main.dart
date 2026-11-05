import 'package:flutter/material.dart';

import 'data/base_locale.dart';
import 'data/depot_contenu.dart';
import 'data/depot_session.dart';
import 'domain/module.dart';
import 'ui/accueil/ecran_accueil.dart';
import 'ui/theme_tokam.dart';

void main() => runApp(const AppTokam());

class AppTokam extends StatelessWidget {
  const AppTokam({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'TOKAM Terrain',
      debugShowCheckedModeBanner: false,
      theme: themeTokam(),
      home: const _ChargementModule(),
    );
  }
}

/// Loads the module from the bundled asset. This is the only startup path, and
/// it never touches the network: the app must be usable in airplane mode from
/// first launch.
class _ChargementModule extends StatefulWidget {
  const _ChargementModule();

  @override
  State<_ChargementModule> createState() => _ChargementModuleState();
}

class _ChargementModuleState extends State<_ChargementModule> {
  late final Future<Module> _module = const DepotContenu().chargerModule08();

  /// Opened once for the whole app: SQLite lives on the device, and nothing in
  /// this startup path touches a network.
  late final DepotSession _depot = DepotSession(BaseLocale());

  @override
  Widget build(BuildContext context) {
    return FutureBuilder<Module>(
      future: _module,
      builder: (context, snapshot) {
        if (snapshot.hasError) {
          return Scaffold(
            body: Center(
              child: Padding(
                padding: const EdgeInsets.all(24),
                child: Text(
                  'Le module n a pas pu etre lu : ${snapshot.error}',
                  style: Theme.of(context).textTheme.bodyLarge,
                ),
              ),
            ),
          );
        }
        final module = snapshot.data;
        if (module == null) {
          return const Scaffold(
            body: Center(child: CircularProgressIndicator()),
          );
        }
        return EcranAccueil(module: module, depot: _depot);
      },
    );
  }
}
