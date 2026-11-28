package cm.tokam.terrain

import android.content.Intent
import androidx.core.content.FileProvider
import io.flutter.embedding.android.FlutterActivity
import io.flutter.embedding.engine.FlutterEngine
import io.flutter.plugin.common.MethodChannel
import java.io.File

class MainActivity : FlutterActivity() {
    override fun configureFlutterEngine(flutterEngine: FlutterEngine) {
        super.configureFlutterEngine(flutterEngine)
        // Partage hors-ligne du paquet de synchronisation : Bluetooth, WhatsApp
        // une fois en ville, cable vers le telephone du superviseur. Aucun reseau
        // requis, aucun paquet tiers.
        MethodChannel(flutterEngine.dartExecutor.binaryMessenger, "cm.tokam.terrain/partage")
            .setMethodCallHandler { appel, resultat ->
                if (appel.method != "partagerFichier") {
                    resultat.notImplemented()
                    return@setMethodCallHandler
                }
                try {
                    val chemin = appel.argument<String>("chemin")!!
                    val titre = appel.argument<String>("titre") ?: "TOKAM"
                    val uri = FileProvider.getUriForFile(
                        this, "$packageName.fichiers", File(chemin)
                    )
                    val envoi = Intent(Intent.ACTION_SEND).apply {
                        type = "application/json"
                        putExtra(Intent.EXTRA_STREAM, uri)
                        putExtra(Intent.EXTRA_SUBJECT, titre)
                        addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
                    }
                    startActivity(Intent.createChooser(envoi, titre))
                    resultat.success(true)
                } catch (e: Exception) {
                    resultat.error("partage", e.message, null)
                }
            }
    }
}
