import 'dart:async';

import 'package:flutter/foundation.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_localizations/flutter_localizations.dart';
import 'package:intl/intl.dart' as intl;

import 'app_localizations_en.dart';
import 'app_localizations_fr.dart';
import 'app_localizations_pcm.dart';
import 'app_localizations_ybb.dart';

// ignore_for_file: type=lint

/// Callers can lookup localized strings with an instance of AppLocalizations
/// returned by `AppLocalizations.of(context)`.
///
/// Applications need to include `AppLocalizations.delegate()` in their app's
/// `localizationDelegates` list, and the locales they support in the app's
/// `supportedLocales` list. For example:
///
/// ```dart
/// import 'l10n/app_localizations.dart';
///
/// return MaterialApp(
///   localizationsDelegates: AppLocalizations.localizationsDelegates,
///   supportedLocales: AppLocalizations.supportedLocales,
///   home: MyApplicationHome(),
/// );
/// ```
///
/// ## Update pubspec.yaml
///
/// Please make sure to update your pubspec.yaml to include the following
/// packages:
///
/// ```yaml
/// dependencies:
///   # Internationalization support.
///   flutter_localizations:
///     sdk: flutter
///   intl: any # Use the pinned version from flutter_localizations
///
///   # Rest of dependencies
/// ```
///
/// ## iOS Applications
///
/// iOS applications define key application metadata, including supported
/// locales, in an Info.plist file that is built into the application bundle.
/// To configure the locales supported by your app, you’ll need to edit this
/// file.
///
/// First, open your project’s ios/Runner.xcworkspace Xcode workspace file.
/// Then, in the Project Navigator, open the Info.plist file under the Runner
/// project’s Runner folder.
///
/// Next, select the Information Property List item, select Add Item from the
/// Editor menu, then select Localizations from the pop-up menu.
///
/// Select and expand the newly-created Localizations item then, for each
/// locale your application supports, add a new item and select the locale
/// you wish to add from the pop-up menu in the Value field. This list should
/// be consistent with the languages listed in the AppLocalizations.supportedLocales
/// property.
abstract class AppLocalizations {
  AppLocalizations(String locale)
    : localeName = intl.Intl.canonicalizedLocale(locale.toString());

  final String localeName;

  static AppLocalizations of(BuildContext context) {
    return Localizations.of<AppLocalizations>(context, AppLocalizations)!;
  }

  static const LocalizationsDelegate<AppLocalizations> delegate =
      _AppLocalizationsDelegate();

  /// A list of this localizations delegate along with the default localizations
  /// delegates.
  ///
  /// Returns a list of localizations delegates containing this delegate along with
  /// GlobalMaterialLocalizations.delegate, GlobalCupertinoLocalizations.delegate,
  /// and GlobalWidgetsLocalizations.delegate.
  ///
  /// Additional delegates can be added by appending to this list in
  /// MaterialApp. This list does not have to be used at all if a custom list
  /// of delegates is preferred or required.
  static const List<LocalizationsDelegate<dynamic>> localizationsDelegates =
      <LocalizationsDelegate<dynamic>>[
        delegate,
        GlobalMaterialLocalizations.delegate,
        GlobalCupertinoLocalizations.delegate,
        GlobalWidgetsLocalizations.delegate,
      ];

  /// A list of this localizations delegate's supported locales.
  static const List<Locale> supportedLocales = <Locale>[
    Locale('en'),
    Locale('fr'),
    Locale('pcm'),
    Locale('ybb'),
  ];

  /// No description provided for @appTitre.
  ///
  /// In fr, this message translates to:
  /// **'TOKAM Terrain'**
  String get appTitre;

  /// No description provided for @splashDevise.
  ///
  /// In fr, this message translates to:
  /// **'Parle-lui.'**
  String get splashDevise;

  /// No description provided for @splashSousTitre.
  ///
  /// In fr, this message translates to:
  /// **'Parentalité positive — MINPROFF · UNICEF'**
  String get splashSousTitre;

  /// No description provided for @navAccueil.
  ///
  /// In fr, this message translates to:
  /// **'Accueil'**
  String get navAccueil;

  /// No description provided for @navCours.
  ///
  /// In fr, this message translates to:
  /// **'Cours'**
  String get navCours;

  /// No description provided for @navSuivi.
  ///
  /// In fr, this message translates to:
  /// **'Suivi'**
  String get navSuivi;

  /// No description provided for @navEnvoi.
  ///
  /// In fr, this message translates to:
  /// **'Envoi'**
  String get navEnvoi;

  /// No description provided for @demoBandeau.
  ///
  /// In fr, this message translates to:
  /// **'Données de démonstration'**
  String get demoBandeau;

  /// No description provided for @horsLigne.
  ///
  /// In fr, this message translates to:
  /// **'Fonctionne sans réseau'**
  String get horsLigne;

  /// No description provided for @ecouter.
  ///
  /// In fr, this message translates to:
  /// **'Écouter'**
  String get ecouter;

  /// No description provided for @ecouterEn.
  ///
  /// In fr, this message translates to:
  /// **'Écouter en {langue}'**
  String ecouterEn(Object langue);

  /// No description provided for @audioIndisponible.
  ///
  /// In fr, this message translates to:
  /// **'Enregistrement pas encore disponible dans cette langue.'**
  String get audioIndisponible;

  /// No description provided for @audioEnCours.
  ///
  /// In fr, this message translates to:
  /// **'Lecture en cours'**
  String get audioEnCours;

  /// No description provided for @arreter.
  ///
  /// In fr, this message translates to:
  /// **'Arrêter'**
  String get arreter;

  /// No description provided for @fermer.
  ///
  /// In fr, this message translates to:
  /// **'Fermer'**
  String get fermer;

  /// No description provided for @enregistrer.
  ///
  /// In fr, this message translates to:
  /// **'Enregistrer'**
  String get enregistrer;

  /// No description provided for @oui.
  ///
  /// In fr, this message translates to:
  /// **'Oui'**
  String get oui;

  /// No description provided for @non.
  ///
  /// In fr, this message translates to:
  /// **'Non'**
  String get non;

  /// No description provided for @nonDit.
  ///
  /// In fr, this message translates to:
  /// **'Ne sait pas'**
  String get nonDit;

  /// No description provided for @minutesCourt.
  ///
  /// In fr, this message translates to:
  /// **'{n} min'**
  String minutesCourt(Object n);

  /// No description provided for @moduleCode.
  ///
  /// In fr, this message translates to:
  /// **'Module {code}'**
  String moduleCode(Object code);

  /// No description provided for @langueFr.
  ///
  /// In fr, this message translates to:
  /// **'Français'**
  String get langueFr;

  /// No description provided for @langueEn.
  ///
  /// In fr, this message translates to:
  /// **'English'**
  String get langueEn;

  /// No description provided for @languePcm.
  ///
  /// In fr, this message translates to:
  /// **'Pidgin camerounais'**
  String get languePcm;

  /// No description provided for @langueYbb.
  ///
  /// In fr, this message translates to:
  /// **'Yemba'**
  String get langueYbb;

  /// No description provided for @accueilBonjour.
  ///
  /// In fr, this message translates to:
  /// **'Bonjour'**
  String get accueilBonjour;

  /// No description provided for @accueilGroupe.
  ///
  /// In fr, this message translates to:
  /// **'Votre groupe'**
  String get accueilGroupe;

  /// No description provided for @accueilProchaineSeance.
  ///
  /// In fr, this message translates to:
  /// **'Prochaine séance'**
  String get accueilProchaineSeance;

  /// No description provided for @accueilCommencer.
  ///
  /// In fr, this message translates to:
  /// **'Commencer la séance'**
  String get accueilCommencer;

  /// No description provided for @accueilPreparer.
  ///
  /// In fr, this message translates to:
  /// **'Préparer ma séance'**
  String get accueilPreparer;

  /// No description provided for @accueilProgression.
  ///
  /// In fr, this message translates to:
  /// **'{faits} modules terminés sur {total}'**
  String accueilProgression(Object faits, Object total);

  /// No description provided for @accueilParents.
  ///
  /// In fr, this message translates to:
  /// **'{n} parents inscrits'**
  String accueilParents(Object n);

  /// No description provided for @accueilAucunGroupe.
  ///
  /// In fr, this message translates to:
  /// **'Aucun groupe sur cet appareil'**
  String get accueilAucunGroupe;

  /// No description provided for @accueilAucunGroupeAide.
  ///
  /// In fr, this message translates to:
  /// **'Créez votre groupe de parents, ou chargez la démonstration pour découvrir l\'application.'**
  String get accueilAucunGroupeAide;

  /// No description provided for @accueilCreerGroupe.
  ///
  /// In fr, this message translates to:
  /// **'Créer un groupe'**
  String get accueilCreerGroupe;

  /// No description provided for @accueilInstallerDemo.
  ///
  /// In fr, this message translates to:
  /// **'Charger la démonstration'**
  String get accueilInstallerDemo;

  /// No description provided for @accueilDemoExplication.
  ///
  /// In fr, this message translates to:
  /// **'Deux groupes de la Menoua avec des séances déjà tenues. Données fictives, toujours étiquetées comme telles.'**
  String get accueilDemoExplication;

  /// No description provided for @accueilCycleTermine.
  ///
  /// In fr, this message translates to:
  /// **'Cycle terminé : tous les modules ont été tenus.'**
  String get accueilCycleTermine;

  /// No description provided for @accueilChangerGroupe.
  ///
  /// In fr, this message translates to:
  /// **'Changer de groupe'**
  String get accueilChangerGroupe;

  /// No description provided for @accueilSignaler.
  ///
  /// In fr, this message translates to:
  /// **'Signaler une situation grave'**
  String get accueilSignaler;

  /// No description provided for @accueilReglages.
  ///
  /// In fr, this message translates to:
  /// **'Réglages'**
  String get accueilReglages;

  /// No description provided for @accueilModuleIndisponible.
  ///
  /// In fr, this message translates to:
  /// **'Ce module n\'est pas encore transcrit dans l\'application.'**
  String get accueilModuleIndisponible;

  /// No description provided for @syncEnAttente.
  ///
  /// In fr, this message translates to:
  /// **'{n, plural, =0{Rien en attente d\'envoi} =1{1 séance en attente d\'envoi} other{{n} séances en attente d\'envoi}}'**
  String syncEnAttente(int n);

  /// No description provided for @syncAJour.
  ///
  /// In fr, this message translates to:
  /// **'Tout est envoyé'**
  String get syncAJour;

  /// No description provided for @coursTitre.
  ///
  /// In fr, this message translates to:
  /// **'Espace cours'**
  String get coursTitre;

  /// No description provided for @coursSousTitre.
  ///
  /// In fr, this message translates to:
  /// **'Le guide du facilitateur, module par module'**
  String get coursSousTitre;

  /// No description provided for @etatNonCommence.
  ///
  /// In fr, this message translates to:
  /// **'Non commencé'**
  String get etatNonCommence;

  /// No description provided for @etatEnCours.
  ///
  /// In fr, this message translates to:
  /// **'En cours'**
  String get etatEnCours;

  /// No description provided for @etatTermine.
  ///
  /// In fr, this message translates to:
  /// **'Terminé'**
  String get etatTermine;

  /// No description provided for @coursATranscrire.
  ///
  /// In fr, this message translates to:
  /// **'Contenu en cours de transcription'**
  String get coursATranscrire;

  /// No description provided for @coursSequences.
  ///
  /// In fr, this message translates to:
  /// **'{n} séquences'**
  String coursSequences(Object n);

  /// No description provided for @coursIllisible.
  ///
  /// In fr, this message translates to:
  /// **'Fichier de module illisible'**
  String get coursIllisible;

  /// No description provided for @coursHorsCycle.
  ///
  /// In fr, this message translates to:
  /// **'Séance complémentaire'**
  String get coursHorsCycle;

  /// No description provided for @moduleObjectifs.
  ///
  /// In fr, this message translates to:
  /// **'Objectifs'**
  String get moduleObjectifs;

  /// No description provided for @moduleMessagesCles.
  ///
  /// In fr, this message translates to:
  /// **'Messages clés'**
  String get moduleMessagesCles;

  /// No description provided for @moduleSlogan.
  ///
  /// In fr, this message translates to:
  /// **'Slogan'**
  String get moduleSlogan;

  /// No description provided for @moduleDeroule.
  ///
  /// In fr, this message translates to:
  /// **'Déroulé minute par minute'**
  String get moduleDeroule;

  /// No description provided for @moduleMateriel.
  ///
  /// In fr, this message translates to:
  /// **'Matériel et outils visuels'**
  String get moduleMateriel;

  /// No description provided for @moduleAucunMateriel.
  ///
  /// In fr, this message translates to:
  /// **'Le guide ne liste pas de matériel pour ce module.'**
  String get moduleAucunMateriel;

  /// No description provided for @moduleDevoir.
  ///
  /// In fr, this message translates to:
  /// **'Devoir à la maison'**
  String get moduleDevoir;

  /// No description provided for @moduleEvaluation.
  ///
  /// In fr, this message translates to:
  /// **'Questions d\'évaluation'**
  String get moduleEvaluation;

  /// No description provided for @moduleVoix.
  ///
  /// In fr, this message translates to:
  /// **'Voix des parents'**
  String get moduleVoix;

  /// No description provided for @moduleVoixAide.
  ///
  /// In fr, this message translates to:
  /// **'Réponses du guide enregistrées par un locuteur natif. Aucune voix de synthèse.'**
  String get moduleVoixAide;

  /// No description provided for @moduleAudio.
  ///
  /// In fr, this message translates to:
  /// **'Audio des séquences'**
  String get moduleAudio;

  /// No description provided for @moduleAudioAucun.
  ///
  /// In fr, this message translates to:
  /// **'Pas encore d\'enregistrement pour ce module.'**
  String get moduleAudioAucun;

  /// No description provided for @modulePages.
  ///
  /// In fr, this message translates to:
  /// **'Guide du facilitateur, pages {debut} à {fin}'**
  String modulePages(Object debut, Object fin);

  /// No description provided for @moduleADebut.
  ///
  /// In fr, this message translates to:
  /// **'à {minute} min'**
  String moduleADebut(Object minute);

  /// No description provided for @moduleDureeInconnue.
  ///
  /// In fr, this message translates to:
  /// **'durée à relever'**
  String get moduleDureeInconnue;

  /// No description provided for @moduleEtatGroupe.
  ///
  /// In fr, this message translates to:
  /// **'Pour votre groupe'**
  String get moduleEtatGroupe;

  /// No description provided for @moduleDuree.
  ///
  /// In fr, this message translates to:
  /// **'{n} minutes au total'**
  String moduleDuree(Object n);

  /// No description provided for @preparerTitre.
  ///
  /// In fr, this message translates to:
  /// **'Préparer ma séance'**
  String get preparerTitre;

  /// No description provided for @preparerAide.
  ///
  /// In fr, this message translates to:
  /// **'Cochez au fur et à mesure. Tout reste sur l\'appareil.'**
  String get preparerAide;

  /// No description provided for @preparerApporter.
  ///
  /// In fr, this message translates to:
  /// **'À apporter'**
  String get preparerApporter;

  /// No description provided for @preparerRelire.
  ///
  /// In fr, this message translates to:
  /// **'À relire avant la séance'**
  String get preparerRelire;

  /// No description provided for @preparerLangue.
  ///
  /// In fr, this message translates to:
  /// **'Langue du groupe'**
  String get preparerLangue;

  /// No description provided for @preparerPret.
  ///
  /// In fr, this message translates to:
  /// **'{faits} sur {total} prêts'**
  String preparerPret(Object faits, Object total);

  /// No description provided for @typeAccueil.
  ///
  /// In fr, this message translates to:
  /// **'Accueil'**
  String get typeAccueil;

  /// No description provided for @typeEvaluationDevoir.
  ///
  /// In fr, this message translates to:
  /// **'Retour sur le devoir'**
  String get typeEvaluationDevoir;

  /// No description provided for @typeObjectifs.
  ///
  /// In fr, this message translates to:
  /// **'Objectifs'**
  String get typeObjectifs;

  /// No description provided for @typeExpose.
  ///
  /// In fr, this message translates to:
  /// **'Exposé'**
  String get typeExpose;

  /// No description provided for @typeBrainstorming.
  ///
  /// In fr, this message translates to:
  /// **'Brainstorming'**
  String get typeBrainstorming;

  /// No description provided for @typeConte.
  ///
  /// In fr, this message translates to:
  /// **'Conte'**
  String get typeConte;

  /// No description provided for @typeJeuDeRole.
  ///
  /// In fr, this message translates to:
  /// **'Jeu de rôle'**
  String get typeJeuDeRole;

  /// No description provided for @typeTravauxGroupe.
  ///
  /// In fr, this message translates to:
  /// **'Travaux de groupe'**
  String get typeTravauxGroupe;

  /// No description provided for @typeBriseGlace.
  ///
  /// In fr, this message translates to:
  /// **'Brise-glace'**
  String get typeBriseGlace;

  /// No description provided for @typeEvaluationSession.
  ///
  /// In fr, this message translates to:
  /// **'Évaluation'**
  String get typeEvaluationSession;

  /// No description provided for @typeDevoir.
  ///
  /// In fr, this message translates to:
  /// **'Devoir à la maison'**
  String get typeDevoir;

  /// No description provided for @typeCloture.
  ///
  /// In fr, this message translates to:
  /// **'Clôture'**
  String get typeCloture;

  /// No description provided for @respAnimateur.
  ///
  /// In fr, this message translates to:
  /// **'Le facilitateur'**
  String get respAnimateur;

  /// No description provided for @respParticipants.
  ///
  /// In fr, this message translates to:
  /// **'Les parents'**
  String get respParticipants;

  /// No description provided for @respLesDeux.
  ///
  /// In fr, this message translates to:
  /// **'Facilitateur et parents'**
  String get respLesDeux;

  /// No description provided for @presencesTitre.
  ///
  /// In fr, this message translates to:
  /// **'Liste de présence'**
  String get presencesTitre;

  /// No description provided for @presencesCompteur.
  ///
  /// In fr, this message translates to:
  /// **'{presents} présents sur {inscrits} inscrits'**
  String presencesCompteur(Object inscrits, Object presents);

  /// No description provided for @presencesVide.
  ///
  /// In fr, this message translates to:
  /// **'Aucun parent inscrit dans ce groupe. Inscrivez le premier parent.'**
  String get presencesVide;

  /// No description provided for @presencesInscrire.
  ///
  /// In fr, this message translates to:
  /// **'Inscrire un parent'**
  String get presencesInscrire;

  /// No description provided for @presencesDemarrer.
  ///
  /// In fr, this message translates to:
  /// **'Démarrer la séance'**
  String get presencesDemarrer;

  /// No description provided for @presencesComplet.
  ///
  /// In fr, this message translates to:
  /// **'Groupe complet : le guide fixe 20 parents maximum par facilitateur.'**
  String get presencesComplet;

  /// No description provided for @presencesToucher.
  ///
  /// In fr, this message translates to:
  /// **'Touchez un parent pour le marquer présent.'**
  String get presencesToucher;

  /// No description provided for @parentN.
  ///
  /// In fr, this message translates to:
  /// **'Parent {n}'**
  String parentN(Object n);

  /// No description provided for @parentDetails.
  ///
  /// In fr, this message translates to:
  /// **'Enfant {tranche} ans · {langue}'**
  String parentDetails(Object langue, Object tranche);

  /// No description provided for @inscriptionTitre.
  ///
  /// In fr, this message translates to:
  /// **'Inscrire un parent'**
  String get inscriptionTitre;

  /// No description provided for @inscriptionAide.
  ///
  /// In fr, this message translates to:
  /// **'Le numéro sert seulement à reconnaître le parent d\'une séance à l\'autre. Il est transformé dès la saisie et n\'est jamais conservé en clair.'**
  String get inscriptionAide;

  /// No description provided for @inscriptionTelephone.
  ///
  /// In fr, this message translates to:
  /// **'Numéro de téléphone'**
  String get inscriptionTelephone;

  /// No description provided for @inscriptionErreurTelephone.
  ///
  /// In fr, this message translates to:
  /// **'Numéro attendu : 9 chiffres commençant par 6, par exemple 6 99 00 11 22.'**
  String get inscriptionErreurTelephone;

  /// No description provided for @inscriptionSexe.
  ///
  /// In fr, this message translates to:
  /// **'Le parent est'**
  String get inscriptionSexe;

  /// No description provided for @sexeF.
  ///
  /// In fr, this message translates to:
  /// **'Une femme'**
  String get sexeF;

  /// No description provided for @sexeM.
  ///
  /// In fr, this message translates to:
  /// **'Un homme'**
  String get sexeM;

  /// No description provided for @inscriptionRole.
  ///
  /// In fr, this message translates to:
  /// **'Rôle auprès de l\'enfant'**
  String get inscriptionRole;

  /// No description provided for @roleMere.
  ///
  /// In fr, this message translates to:
  /// **'Mère'**
  String get roleMere;

  /// No description provided for @rolePere.
  ///
  /// In fr, this message translates to:
  /// **'Père'**
  String get rolePere;

  /// No description provided for @roleGrandParent.
  ///
  /// In fr, this message translates to:
  /// **'Grand-parent'**
  String get roleGrandParent;

  /// No description provided for @roleTuteur.
  ///
  /// In fr, this message translates to:
  /// **'Tuteur'**
  String get roleTuteur;

  /// No description provided for @roleAutre.
  ///
  /// In fr, this message translates to:
  /// **'Autre'**
  String get roleAutre;

  /// No description provided for @inscriptionTranche.
  ///
  /// In fr, this message translates to:
  /// **'Âge de l\'enfant'**
  String get inscriptionTranche;

  /// No description provided for @inscriptionLangue.
  ///
  /// In fr, this message translates to:
  /// **'Langue du parent'**
  String get inscriptionLangue;

  /// No description provided for @inscriptionHandicap.
  ///
  /// In fr, this message translates to:
  /// **'Situation de handicap (parent ou enfant)'**
  String get inscriptionHandicap;

  /// No description provided for @inscriptionValider.
  ///
  /// In fr, this message translates to:
  /// **'Inscrire'**
  String get inscriptionValider;

  /// No description provided for @inscriptionSansDonneeEnfant.
  ///
  /// In fr, this message translates to:
  /// **'Aucun nom, aucune photo, aucune date de naissance.'**
  String get inscriptionSansDonneeEnfant;

  /// No description provided for @sequenceNsurM.
  ///
  /// In fr, this message translates to:
  /// **'Séquence {n} sur {total}'**
  String sequenceNsurM(Object n, Object total);

  /// No description provided for @tempsRestant.
  ///
  /// In fr, this message translates to:
  /// **'Temps restant'**
  String get tempsRestant;

  /// No description provided for @tempsDepasse.
  ///
  /// In fr, this message translates to:
  /// **'Temps dépassé'**
  String get tempsDepasse;

  /// No description provided for @tempsEcouleSansDuree.
  ///
  /// In fr, this message translates to:
  /// **'Temps écoulé (durée à relever dans le guide)'**
  String get tempsEcouleSansDuree;

  /// No description provided for @sequenceSuivante.
  ///
  /// In fr, this message translates to:
  /// **'Séquence suivante'**
  String get sequenceSuivante;

  /// No description provided for @terminerSeance.
  ///
  /// In fr, this message translates to:
  /// **'Terminer la séance'**
  String get terminerSeance;

  /// No description provided for @precedente.
  ///
  /// In fr, this message translates to:
  /// **'Précédente'**
  String get precedente;

  /// No description provided for @passer.
  ///
  /// In fr, this message translates to:
  /// **'Passer'**
  String get passer;

  /// No description provided for @pause.
  ///
  /// In fr, this message translates to:
  /// **'Mettre en pause'**
  String get pause;

  /// No description provided for @reprendre.
  ///
  /// In fr, this message translates to:
  /// **'Reprendre'**
  String get reprendre;

  /// No description provided for @titreARelever.
  ///
  /// In fr, this message translates to:
  /// **'Titre à relever dans le guide'**
  String get titreARelever;

  /// No description provided for @contenuManquant.
  ///
  /// In fr, this message translates to:
  /// **'Texte officiel manquant — ne pas lire'**
  String get contenuManquant;

  /// No description provided for @contenuManquantSemantique.
  ///
  /// In fr, this message translates to:
  /// **'Contenu officiel manquant. Ne pas lire aux parents.'**
  String get contenuManquantSemantique;

  /// No description provided for @imageAbsente.
  ///
  /// In fr, this message translates to:
  /// **'Image de la boîte à images pas encore dans le pack : {chemin}'**
  String imageAbsente(Object chemin);

  /// No description provided for @finTitre.
  ///
  /// In fr, this message translates to:
  /// **'Fin de la séance'**
  String get finTitre;

  /// No description provided for @finCeQuiAEteFait.
  ///
  /// In fr, this message translates to:
  /// **'Ce qui a été fait'**
  String get finCeQuiAEteFait;

  /// No description provided for @finFidelite.
  ///
  /// In fr, this message translates to:
  /// **'des séquences du module réalisées'**
  String get finFidelite;

  /// No description provided for @finPresents.
  ///
  /// In fr, this message translates to:
  /// **'parents présents'**
  String get finPresents;

  /// No description provided for @finMesureAuto.
  ///
  /// In fr, this message translates to:
  /// **'Ces chiffres viennent du déroulé de la séance. Personne ne les a saisis.'**
  String get finMesureAuto;

  /// No description provided for @finDevoirRevu.
  ///
  /// In fr, this message translates to:
  /// **'Le devoir de la séance précédente a été revu'**
  String get finDevoirRevu;

  /// No description provided for @finEvaluation.
  ///
  /// In fr, this message translates to:
  /// **'Évaluation du groupe'**
  String get finEvaluation;

  /// No description provided for @finEvaluationAide.
  ///
  /// In fr, this message translates to:
  /// **'Part des parents qui ont bien répondu aux {n} questions d\'évaluation.'**
  String finEvaluationAide(Object n);

  /// No description provided for @finEvaluationValeur.
  ///
  /// In fr, this message translates to:
  /// **'{pourcent} % de bonnes réponses'**
  String finEvaluationValeur(Object pourcent);

  /// No description provided for @finSignature.
  ///
  /// In fr, this message translates to:
  /// **'Signature du facilitateur'**
  String get finSignature;

  /// No description provided for @finSignatureAide.
  ///
  /// In fr, this message translates to:
  /// **'Le guide demande votre signature sur la liste de présence et sur le contrôle de fidélité. La mesure automatique ne la remplace pas.'**
  String get finSignatureAide;

  /// No description provided for @finSignatureChamp.
  ///
  /// In fr, this message translates to:
  /// **'Nom et qualité'**
  String get finSignatureChamp;

  /// No description provided for @finSignatureExemple.
  ///
  /// In fr, this message translates to:
  /// **'Ex. : NGUEMO Marie, relais communautaire'**
  String get finSignatureExemple;

  /// No description provided for @finSigner.
  ///
  /// In fr, this message translates to:
  /// **'Signer et clôturer'**
  String get finSigner;

  /// No description provided for @finEnregistree.
  ///
  /// In fr, this message translates to:
  /// **'Séance signée et enregistrée sur l\'appareil.'**
  String get finEnregistree;

  /// No description provided for @finEnFile.
  ///
  /// In fr, this message translates to:
  /// **'Elle partira vers la plateforme dès que le réseau revient.'**
  String get finEnFile;

  /// No description provided for @finCertificats.
  ///
  /// In fr, this message translates to:
  /// **'Certificats'**
  String get finCertificats;

  /// No description provided for @finAucunPresent.
  ///
  /// In fr, this message translates to:
  /// **'Aucun parent présent : aucun certificat à examiner.'**
  String get finAucunPresent;

  /// No description provided for @finCertificatsDelivres.
  ///
  /// In fr, this message translates to:
  /// **'Certificats délivrés : {n}'**
  String finCertificatsDelivres(Object n);

  /// No description provided for @finCertificatsAttente.
  ///
  /// In fr, this message translates to:
  /// **'{n} parents n\'ont pas encore droit au certificat : le guide le réserve à ceux qui ont suivi les {cycle} séances du cycle. Il leur reste des séances, ce n\'est pas un refus.'**
  String finCertificatsAttente(Object cycle, Object n);

  /// No description provided for @finRetourAccueil.
  ///
  /// In fr, this message translates to:
  /// **'Retour à l\'accueil'**
  String get finRetourAccueil;

  /// No description provided for @suiviTitre.
  ///
  /// In fr, this message translates to:
  /// **'Tableau de bord'**
  String get suiviTitre;

  /// No description provided for @suiviCalculLocal.
  ///
  /// In fr, this message translates to:
  /// **'Calculé sur l\'appareil, sans réseau.'**
  String get suiviCalculLocal;

  /// No description provided for @kpiParents.
  ///
  /// In fr, this message translates to:
  /// **'Parents inscrits'**
  String get kpiParents;

  /// No description provided for @kpiAssiduite.
  ///
  /// In fr, this message translates to:
  /// **'Assiduité moyenne'**
  String get kpiAssiduite;

  /// No description provided for @kpiCompletion.
  ///
  /// In fr, this message translates to:
  /// **'Cycle réalisé'**
  String get kpiCompletion;

  /// No description provided for @kpiFidelite.
  ///
  /// In fr, this message translates to:
  /// **'Fidélité au guide'**
  String get kpiFidelite;

  /// No description provided for @kpiCertificats.
  ///
  /// In fr, this message translates to:
  /// **'Certificats'**
  String get kpiCertificats;

  /// No description provided for @kpiAlertes.
  ///
  /// In fr, this message translates to:
  /// **'Alertes transmises'**
  String get kpiAlertes;

  /// No description provided for @kpiAJour.
  ///
  /// In fr, this message translates to:
  /// **'Parents à jour'**
  String get kpiAJour;

  /// No description provided for @kpiPourcent.
  ///
  /// In fr, this message translates to:
  /// **'{n} %'**
  String kpiPourcent(Object n);

  /// No description provided for @kpiAucun.
  ///
  /// In fr, this message translates to:
  /// **'—'**
  String get kpiAucun;

  /// No description provided for @suiviFrise.
  ///
  /// In fr, this message translates to:
  /// **'Progression du cycle'**
  String get suiviFrise;

  /// No description provided for @suiviAssiduiteParSeance.
  ///
  /// In fr, this message translates to:
  /// **'Assiduité par séance'**
  String get suiviAssiduiteParSeance;

  /// No description provided for @suiviParents.
  ///
  /// In fr, this message translates to:
  /// **'Parents du groupe'**
  String get suiviParents;

  /// No description provided for @suiviAucuneSeance.
  ///
  /// In fr, this message translates to:
  /// **'Aucune séance clôturée pour l\'instant.'**
  String get suiviAucuneSeance;

  /// No description provided for @parentSeances.
  ///
  /// In fr, this message translates to:
  /// **'{suivies} séances sur {tenues}'**
  String parentSeances(Object suivies, Object tenues);

  /// No description provided for @parentCertifie.
  ///
  /// In fr, this message translates to:
  /// **'Certifié'**
  String get parentCertifie;

  /// No description provided for @parentAJour.
  ///
  /// In fr, this message translates to:
  /// **'À jour'**
  String get parentAJour;

  /// No description provided for @parentManquees.
  ///
  /// In fr, this message translates to:
  /// **'Absences : {n}'**
  String parentManquees(Object n);

  /// No description provided for @parentModulesSuivis.
  ///
  /// In fr, this message translates to:
  /// **'Modules suivis'**
  String get parentModulesSuivis;

  /// No description provided for @parentConfidentialite.
  ///
  /// In fr, this message translates to:
  /// **'Aucune donnée sur l\'enfant n\'est enregistrée, hormis la tranche d\'âge.'**
  String get parentConfidentialite;

  /// No description provided for @parentSeancesSuivies.
  ///
  /// In fr, this message translates to:
  /// **'Séances suivies'**
  String get parentSeancesSuivies;

  /// No description provided for @parentPresence.
  ///
  /// In fr, this message translates to:
  /// **'Présence'**
  String get parentPresence;

  /// No description provided for @envoiTitre.
  ///
  /// In fr, this message translates to:
  /// **'Envoi des données'**
  String get envoiTitre;

  /// No description provided for @envoiAlertesAttente.
  ///
  /// In fr, this message translates to:
  /// **'Alertes en attente d\'envoi : {n}'**
  String envoiAlertesAttente(Object n);

  /// No description provided for @envoiMaintenant.
  ///
  /// In fr, this message translates to:
  /// **'Envoyer maintenant'**
  String get envoiMaintenant;

  /// No description provided for @envoiEnCours.
  ///
  /// In fr, this message translates to:
  /// **'Envoi en cours…'**
  String get envoiEnCours;

  /// No description provided for @envoiReussi.
  ///
  /// In fr, this message translates to:
  /// **'Envoyé : {n} séances reçues par la plateforme.'**
  String envoiReussi(Object n);

  /// No description provided for @envoiRien.
  ///
  /// In fr, this message translates to:
  /// **'Rien à envoyer.'**
  String get envoiRien;

  /// No description provided for @envoiHorsLigne.
  ///
  /// In fr, this message translates to:
  /// **'Pas de réseau. Les séances restent sur l\'appareil et partiront plus tard.'**
  String get envoiHorsLigne;

  /// No description provided for @envoiRefuse.
  ///
  /// In fr, this message translates to:
  /// **'La plateforme a refusé le paquet ({detail}). Rien n\'est perdu.'**
  String envoiRefuse(Object detail);

  /// No description provided for @envoiAuto.
  ///
  /// In fr, this message translates to:
  /// **'L\'envoi se fait tout seul dès que le réseau revient.'**
  String get envoiAuto;

  /// No description provided for @envoiSansReseau.
  ///
  /// In fr, this message translates to:
  /// **'Pas de réseau du tout ?'**
  String get envoiSansReseau;

  /// No description provided for @envoiFichier.
  ///
  /// In fr, this message translates to:
  /// **'Partager le fichier'**
  String get envoiFichier;

  /// No description provided for @envoiFichierFait.
  ///
  /// In fr, this message translates to:
  /// **'Fichier prêt : {chemin}'**
  String envoiFichierFait(Object chemin);

  /// No description provided for @envoiQr.
  ///
  /// In fr, this message translates to:
  /// **'Montrer le QR code'**
  String get envoiQr;

  /// No description provided for @envoiQrTitre.
  ///
  /// In fr, this message translates to:
  /// **'Paquet en QR code'**
  String get envoiQrTitre;

  /// No description provided for @envoiQrN.
  ///
  /// In fr, this message translates to:
  /// **'Code {i} sur {n}'**
  String envoiQrN(Object i, Object n);

  /// No description provided for @envoiQrAide.
  ///
  /// In fr, this message translates to:
  /// **'Le superviseur scanne chaque code, dans n\'importe quel ordre.'**
  String get envoiQrAide;

  /// No description provided for @envoiSuivant.
  ///
  /// In fr, this message translates to:
  /// **'Code suivant'**
  String get envoiSuivant;

  /// No description provided for @envoiIdempotent.
  ///
  /// In fr, this message translates to:
  /// **'Un paquet envoyé deux fois ne crée aucun doublon.'**
  String get envoiIdempotent;

  /// No description provided for @envoiJournal.
  ///
  /// In fr, this message translates to:
  /// **'Derniers envois'**
  String get envoiJournal;

  /// No description provided for @envoiAdresse.
  ///
  /// In fr, this message translates to:
  /// **'Adresse de la plateforme'**
  String get envoiAdresse;

  /// No description provided for @canalReseau.
  ///
  /// In fr, this message translates to:
  /// **'Réseau'**
  String get canalReseau;

  /// No description provided for @canalFichier.
  ///
  /// In fr, this message translates to:
  /// **'Fichier'**
  String get canalFichier;

  /// No description provided for @canalQr.
  ///
  /// In fr, this message translates to:
  /// **'QR code'**
  String get canalQr;

  /// No description provided for @reglagesTitre.
  ///
  /// In fr, this message translates to:
  /// **'Réglages'**
  String get reglagesTitre;

  /// No description provided for @reglagesLangue.
  ///
  /// In fr, this message translates to:
  /// **'Langue de l\'application'**
  String get reglagesLangue;

  /// No description provided for @reglagesDemo.
  ///
  /// In fr, this message translates to:
  /// **'Démonstration'**
  String get reglagesDemo;

  /// No description provided for @reglagesDemoActive.
  ///
  /// In fr, this message translates to:
  /// **'Les données de démonstration sont chargées.'**
  String get reglagesDemoActive;

  /// No description provided for @reglagesAPropos.
  ///
  /// In fr, this message translates to:
  /// **'TOKAM Terrain {version}. Fonctionne entièrement hors ligne. Aucune donnée identifiant un enfant.'**
  String reglagesAPropos(Object version);

  /// No description provided for @alerteTitre.
  ///
  /// In fr, this message translates to:
  /// **'Signaler une situation'**
  String get alerteTitre;

  /// No description provided for @alerteConsigne.
  ///
  /// In fr, this message translates to:
  /// **'Si un enfant est en danger, alertez d\'abord une personne : centre social, police ou centre de santé. L\'application ne répond jamais seule.'**
  String get alerteConsigne;

  /// No description provided for @alerteNiveau.
  ///
  /// In fr, this message translates to:
  /// **'Gravité'**
  String get alerteNiveau;

  /// No description provided for @alerteDanger.
  ///
  /// In fr, this message translates to:
  /// **'Danger immédiat'**
  String get alerteDanger;

  /// No description provided for @alertePreoccupation.
  ///
  /// In fr, this message translates to:
  /// **'Préoccupation'**
  String get alertePreoccupation;

  /// No description provided for @alerteDestinataire.
  ///
  /// In fr, this message translates to:
  /// **'J\'ai alerté'**
  String get alerteDestinataire;

  /// No description provided for @destCentreSocial.
  ///
  /// In fr, this message translates to:
  /// **'Le centre social'**
  String get destCentreSocial;

  /// No description provided for @destPolice.
  ///
  /// In fr, this message translates to:
  /// **'La police ou la gendarmerie'**
  String get destPolice;

  /// No description provided for @destSante.
  ///
  /// In fr, this message translates to:
  /// **'Le centre de santé'**
  String get destSante;

  /// No description provided for @alerteEnregistrer.
  ///
  /// In fr, this message translates to:
  /// **'Enregistrer l\'alerte'**
  String get alerteEnregistrer;

  /// No description provided for @alerteEnregistree.
  ///
  /// In fr, this message translates to:
  /// **'Alerte enregistrée. Elle est comptée dans le suivi, sans aucun détail.'**
  String get alerteEnregistree;

  /// No description provided for @alerteSansDetail.
  ///
  /// In fr, this message translates to:
  /// **'Aucun détail n\'est enregistré : ni nom, ni description.'**
  String get alerteSansDetail;

  /// No description provided for @groupeTitre.
  ///
  /// In fr, this message translates to:
  /// **'Nouveau groupe'**
  String get groupeTitre;

  /// No description provided for @groupeNom.
  ///
  /// In fr, this message translates to:
  /// **'Nom du groupe'**
  String get groupeNom;

  /// No description provided for @groupeNomExemple.
  ///
  /// In fr, this message translates to:
  /// **'Ex. : Foto — groupe 2'**
  String get groupeNomExemple;

  /// No description provided for @groupeCommune.
  ///
  /// In fr, this message translates to:
  /// **'Commune'**
  String get groupeCommune;

  /// No description provided for @groupeLangue.
  ///
  /// In fr, this message translates to:
  /// **'Langue du groupe'**
  String get groupeLangue;

  /// No description provided for @groupeCreer.
  ///
  /// In fr, this message translates to:
  /// **'Créer le groupe'**
  String get groupeCreer;

  /// No description provided for @journalSeances.
  ///
  /// In fr, this message translates to:
  /// **'{n} séances'**
  String journalSeances(Object n);

  /// No description provided for @connexionTitre.
  ///
  /// In fr, this message translates to:
  /// **'Connexion'**
  String get connexionTitre;

  /// No description provided for @connexionIntro.
  ///
  /// In fr, this message translates to:
  /// **'Connectez-vous avec le compte relais créé par votre superviseur. Ensuite, l’application fonctionne sans réseau.'**
  String get connexionIntro;

  /// No description provided for @connexionIdentifiant.
  ///
  /// In fr, this message translates to:
  /// **'E-mail ou téléphone'**
  String get connexionIdentifiant;

  /// No description provided for @connexionMotDePasse.
  ///
  /// In fr, this message translates to:
  /// **'Mot de passe'**
  String get connexionMotDePasse;

  /// No description provided for @connexionValider.
  ///
  /// In fr, this message translates to:
  /// **'Se connecter'**
  String get connexionValider;

  /// No description provided for @connexionEnCours.
  ///
  /// In fr, this message translates to:
  /// **'Connexion…'**
  String get connexionEnCours;

  /// No description provided for @connexionCode.
  ///
  /// In fr, this message translates to:
  /// **'Activer avec un code'**
  String get connexionCode;

  /// No description provided for @connexionDemo.
  ///
  /// In fr, this message translates to:
  /// **'Découvrir en démonstration'**
  String get connexionDemo;

  /// No description provided for @connexionExplorer.
  ///
  /// In fr, this message translates to:
  /// **'Explorer sans réseau'**
  String get connexionExplorer;

  /// No description provided for @connexionPremiere.
  ///
  /// In fr, this message translates to:
  /// **'La première connexion demande du réseau. Ensuite, tout fonctionne hors ligne.'**
  String get connexionPremiere;

  /// No description provided for @connexionErreurIdentifiants.
  ///
  /// In fr, this message translates to:
  /// **'Identifiant ou mot de passe incorrect.'**
  String get connexionErreurIdentifiants;

  /// No description provided for @connexionErreurLimite.
  ///
  /// In fr, this message translates to:
  /// **'Trop de tentatives. Réessayez dans 15 minutes.'**
  String get connexionErreurLimite;

  /// No description provided for @connexionErreurDesactive.
  ///
  /// In fr, this message translates to:
  /// **'Ce compte est désactivé. Contactez votre superviseur.'**
  String get connexionErreurDesactive;

  /// No description provided for @connexionErreurRole.
  ///
  /// In fr, this message translates to:
  /// **'Ce compte n’est pas un compte relais.'**
  String get connexionErreurRole;

  /// No description provided for @connexionErreurCode.
  ///
  /// In fr, this message translates to:
  /// **'Code inconnu ou expiré. Demandez un nouveau code à votre superviseur.'**
  String get connexionErreurCode;

  /// No description provided for @connexionErreurHorsLigne.
  ///
  /// In fr, this message translates to:
  /// **'Pas de réseau. Rapprochez-vous d’une zone couverte, ou explorez la démonstration sans réseau.'**
  String get connexionErreurHorsLigne;

  /// No description provided for @connexionErreurServeur.
  ///
  /// In fr, this message translates to:
  /// **'La plateforme ne répond pas. Réessayez plus tard.'**
  String get connexionErreurServeur;

  /// No description provided for @codeTitre.
  ///
  /// In fr, this message translates to:
  /// **'Code d’activation'**
  String get codeTitre;

  /// No description provided for @codeIntro.
  ///
  /// In fr, this message translates to:
  /// **'Saisissez le code remis par votre superviseur. Il est valable 48 heures et ne sert qu’une fois.'**
  String get codeIntro;

  /// No description provided for @codeChamp.
  ///
  /// In fr, this message translates to:
  /// **'Code'**
  String get codeChamp;

  /// No description provided for @codeValider.
  ///
  /// In fr, this message translates to:
  /// **'Activer'**
  String get codeValider;

  /// No description provided for @codeDemoAide.
  ///
  /// In fr, this message translates to:
  /// **'Code de démonstration pré-rempli : il relie ce téléphone à l’espace de démonstration Menoua.'**
  String get codeDemoAide;

  /// No description provided for @pinCreerTitre.
  ///
  /// In fr, this message translates to:
  /// **'Choisissez un code secret'**
  String get pinCreerTitre;

  /// No description provided for @pinCreerIntro.
  ///
  /// In fr, this message translates to:
  /// **'4 à 6 chiffres. Il protège les données des parents si le téléphone est prêté.'**
  String get pinCreerIntro;

  /// No description provided for @pinConfirmerTitre.
  ///
  /// In fr, this message translates to:
  /// **'Confirmez le code secret'**
  String get pinConfirmerTitre;

  /// No description provided for @pinDifferent.
  ///
  /// In fr, this message translates to:
  /// **'Les deux codes sont différents. Recommencez.'**
  String get pinDifferent;

  /// No description provided for @pinTitre.
  ///
  /// In fr, this message translates to:
  /// **'Code secret'**
  String get pinTitre;

  /// No description provided for @pinBonjour.
  ///
  /// In fr, this message translates to:
  /// **'Bonjour, {nom}'**
  String pinBonjour(String nom);

  /// No description provided for @pinFaux.
  ///
  /// In fr, this message translates to:
  /// **'Code incorrect.'**
  String get pinFaux;

  /// No description provided for @pinAttendre.
  ///
  /// In fr, this message translates to:
  /// **'Trop d’essais. Patientez {secondes} secondes.'**
  String pinAttendre(int secondes);

  /// No description provided for @pinOublie.
  ///
  /// In fr, this message translates to:
  /// **'Code oublié ? Se reconnecter'**
  String get pinOublie;

  /// No description provided for @pinValider.
  ///
  /// In fr, this message translates to:
  /// **'Valider'**
  String get pinValider;

  /// No description provided for @pinEffacer.
  ///
  /// In fr, this message translates to:
  /// **'Effacer'**
  String get pinEffacer;

  /// No description provided for @compteTitre.
  ///
  /// In fr, this message translates to:
  /// **'Mon compte'**
  String get compteTitre;

  /// No description provided for @compteEspace.
  ///
  /// In fr, this message translates to:
  /// **'Espace : {espace}'**
  String compteEspace(String espace);

  /// No description provided for @compteDemo.
  ///
  /// In fr, this message translates to:
  /// **'Espace de démonstration'**
  String get compteDemo;

  /// No description provided for @compteSansCompte.
  ///
  /// In fr, this message translates to:
  /// **'Démonstration sans compte : les séances restent sur ce téléphone.'**
  String get compteSansCompte;

  /// No description provided for @compteSeConnecter.
  ///
  /// In fr, this message translates to:
  /// **'Se connecter'**
  String get compteSeConnecter;

  /// No description provided for @compteDeconnexion.
  ///
  /// In fr, this message translates to:
  /// **'Se déconnecter'**
  String get compteDeconnexion;

  /// No description provided for @compteDeconnexionAide.
  ///
  /// In fr, this message translates to:
  /// **'Les séances sont d’abord envoyées, puis les données des parents sont effacées de ce téléphone.'**
  String get compteDeconnexionAide;

  /// No description provided for @compteEnAttente.
  ///
  /// In fr, this message translates to:
  /// **'{n} séance(s) n’ont pas pu être envoyées. Si vous vous déconnectez maintenant, elles seront perdues.'**
  String compteEnAttente(int n);

  /// No description provided for @compteDeconnecterQuandMeme.
  ///
  /// In fr, this message translates to:
  /// **'Se déconnecter quand même'**
  String get compteDeconnecterQuandMeme;

  /// No description provided for @compteAnnuler.
  ///
  /// In fr, this message translates to:
  /// **'Annuler'**
  String get compteAnnuler;

  /// No description provided for @envoiNonConnecte.
  ///
  /// In fr, this message translates to:
  /// **'Connectez-vous pour envoyer vos séances.'**
  String get envoiNonConnecte;

  /// No description provided for @envoiCleRefusee.
  ///
  /// In fr, this message translates to:
  /// **'Ce téléphone a été déconnecté par la plateforme. Reconnectez-vous pour envoyer.'**
  String get envoiCleRefusee;

  /// No description provided for @envoiCompteDesactive.
  ///
  /// In fr, this message translates to:
  /// **'Votre compte est désactivé. Contactez votre superviseur.'**
  String get envoiCompteDesactive;
}

class _AppLocalizationsDelegate
    extends LocalizationsDelegate<AppLocalizations> {
  const _AppLocalizationsDelegate();

  @override
  Future<AppLocalizations> load(Locale locale) {
    return SynchronousFuture<AppLocalizations>(lookupAppLocalizations(locale));
  }

  @override
  bool isSupported(Locale locale) =>
      <String>['en', 'fr', 'pcm', 'ybb'].contains(locale.languageCode);

  @override
  bool shouldReload(_AppLocalizationsDelegate old) => false;
}

AppLocalizations lookupAppLocalizations(Locale locale) {
  // Lookup logic when only language code is specified.
  switch (locale.languageCode) {
    case 'en':
      return AppLocalizationsEn();
    case 'fr':
      return AppLocalizationsFr();
    case 'pcm':
      return AppLocalizationsPcm();
    case 'ybb':
      return AppLocalizationsYbb();
  }

  throw FlutterError(
    'AppLocalizations.delegate failed to load unsupported locale "$locale". This is likely '
    'an issue with the localizations generation tool. Please file an issue '
    'on GitHub with a reproducible sample app and the gen-l10n configuration '
    'that was used.',
  );
}
