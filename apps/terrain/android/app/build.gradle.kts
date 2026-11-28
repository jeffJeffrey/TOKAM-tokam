import java.util.Properties

plugins {
    id("com.android.application")
    // The Flutter Gradle Plugin must be applied after the Android and Kotlin Gradle plugins.
    id("dev.flutter.flutter-gradle-plugin")
}

// Release key lives outside git (android/key.properties -> ~/.tokam/). Without
// it, the release build falls back to the debug key so `flutter run --release`
// still works on a fresh checkout.
val proprietesCle = Properties().apply {
    val fichier = rootProject.file("key.properties")
    if (fichier.exists()) fichier.inputStream().use { load(it) }
}

android {
    namespace = "cm.tokam.terrain"
    compileSdk = flutter.compileSdkVersion
    ndkVersion = flutter.ndkVersion

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    defaultConfig {
        applicationId = "cm.tokam.terrain"
        // Android bas de gamme : contrainte produit, voir CLAUDE.md. Flutter 3.50
        // ne supporte plus que l'API 24 (Android 7.0) et au-dela : l'outil
        // `flutter build` reecrit toute valeur inferieure en flutter.minSdkVersion.
        // Couvrir Android 5/6 exigerait de figer une version de Flutter anterieure.
        minSdk = flutter.minSdkVersion
        targetSdk = flutter.targetSdkVersion
        versionCode = flutter.versionCode
        versionName = flutter.versionName
    }

    signingConfigs {
        create("release") {
            if (proprietesCle.getProperty("storeFile") != null) {
                storeFile = file(proprietesCle.getProperty("storeFile"))
                storePassword = proprietesCle.getProperty("storePassword")
                keyAlias = proprietesCle.getProperty("keyAlias")
                keyPassword = proprietesCle.getProperty("keyPassword")
            }
        }
    }

    buildTypes {
        release {
            signingConfig = if (proprietesCle.getProperty("storeFile") != null) {
                signingConfigs.getByName("release")
            } else {
                signingConfigs.getByName("debug")
            }
        }
    }
}

kotlin {
    compilerOptions {
        jvmTarget = org.jetbrains.kotlin.gradle.dsl.JvmTarget.JVM_17
    }
}

flutter {
    source = "../.."
}

dependencies {
    // FileProvider, pour partager le paquet de synchronisation en fichier
    // (Bluetooth, WhatsApp, cable) quand il n'y a pas de reseau.
    implementation("androidx.core:core:1.13.1")
}
