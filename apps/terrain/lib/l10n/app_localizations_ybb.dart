// ignore: unused_import
import 'package:intl/intl.dart' as intl;
import 'app_localizations.dart';

// ignore_for_file: type=lint

/// The translations for Yemba (`ybb`).
class AppLocalizationsYbb extends AppLocalizations {
  AppLocalizationsYbb([String locale = 'ybb']) : super(locale);

  @override
  String get appTitre => 'TOKAM Terrain';

  @override
  String get splashDevise => 'Parle-lui.';

  @override
  String get splashSousTitre => 'Parentalité positive — MINPROFF · UNICEF';

  @override
  String get navAccueil => 'Accueil';

  @override
  String get navCours => 'Cours';

  @override
  String get navSuivi => 'Suivi';

  @override
  String get navEnvoi => 'Envoi';

  @override
  String get demoBandeau => 'Données de démonstration';

  @override
  String get horsLigne => 'Fonctionne sans réseau';

  @override
  String get ecouter => 'Écouter';

  @override
  String ecouterEn(Object langue) {
    return 'Écouter en $langue';
  }

  @override
  String get audioIndisponible =>
      'Enregistrement pas encore disponible dans cette langue.';

  @override
  String get audioEnCours => 'Lecture en cours';

  @override
  String get arreter => 'Arrêter';

  @override
  String get fermer => 'Fermer';

  @override
  String get enregistrer => 'Enregistrer';

  @override
  String get oui => 'Oui';

  @override
  String get non => 'Non';

  @override
  String get nonDit => 'Ne sait pas';

  @override
  String minutesCourt(Object n) {
    return '$n min';
  }

  @override
  String moduleCode(Object code) {
    return 'Module $code';
  }

  @override
  String get langueFr => 'Français';

  @override
  String get langueEn => 'English';

  @override
  String get languePcm => 'Pidgin camerounais';

  @override
  String get langueYbb => 'Yemba';

  @override
  String get accueilBonjour => 'Bonjour';

  @override
  String get accueilGroupe => 'Votre groupe';

  @override
  String get accueilProchaineSeance => 'Prochaine séance';

  @override
  String get accueilCommencer => 'Commencer la séance';

  @override
  String get accueilPreparer => 'Préparer ma séance';

  @override
  String accueilProgression(Object faits, Object total) {
    return '$faits modules terminés sur $total';
  }

  @override
  String accueilParents(Object n) {
    return '$n parents inscrits';
  }

  @override
  String get accueilAucunGroupe => 'Aucun groupe sur cet appareil';

  @override
  String get accueilAucunGroupeAide =>
      'Créez votre groupe de parents, ou chargez la démonstration pour découvrir l\'application.';

  @override
  String get accueilCreerGroupe => 'Créer un groupe';

  @override
  String get accueilInstallerDemo => 'Charger la démonstration';

  @override
  String get accueilDemoExplication =>
      'Deux groupes de la Menoua avec des séances déjà tenues. Données fictives, toujours étiquetées comme telles.';

  @override
  String get accueilCycleTermine =>
      'Cycle terminé : tous les modules ont été tenus.';

  @override
  String get accueilChangerGroupe => 'Changer de groupe';

  @override
  String get accueilSignaler => 'Signaler une situation grave';

  @override
  String get accueilReglages => 'Réglages';

  @override
  String get accueilModuleIndisponible =>
      'Ce module n\'est pas encore transcrit dans l\'application.';

  @override
  String syncEnAttente(int n) {
    String _temp0 = intl.Intl.pluralLogic(
      n,
      locale: localeName,
      other: '$n séances en attente d\'envoi',
      one: '1 séance en attente d\'envoi',
      zero: 'Rien en attente d\'envoi',
    );
    return '$_temp0';
  }

  @override
  String get syncAJour => 'Tout est envoyé';

  @override
  String get coursTitre => 'Espace cours';

  @override
  String get coursSousTitre => 'Le guide du facilitateur, module par module';

  @override
  String get etatNonCommence => 'Non commencé';

  @override
  String get etatEnCours => 'En cours';

  @override
  String get etatTermine => 'Terminé';

  @override
  String get coursATranscrire => 'Contenu en cours de transcription';

  @override
  String coursSequences(Object n) {
    return '$n séquences';
  }

  @override
  String get coursIllisible => 'Fichier de module illisible';

  @override
  String get coursHorsCycle => 'Séance complémentaire';

  @override
  String get moduleObjectifs => 'Objectifs';

  @override
  String get moduleMessagesCles => 'Messages clés';

  @override
  String get moduleSlogan => 'Slogan';

  @override
  String get moduleDeroule => 'Déroulé minute par minute';

  @override
  String get moduleMateriel => 'Matériel et outils visuels';

  @override
  String get moduleAucunMateriel =>
      'Le guide ne liste pas de matériel pour ce module.';

  @override
  String get moduleDevoir => 'Devoir à la maison';

  @override
  String get moduleEvaluation => 'Questions d\'évaluation';

  @override
  String get moduleVoix => 'Voix des parents';

  @override
  String get moduleVoixAide =>
      'Réponses du guide enregistrées par un locuteur natif. Aucune voix de synthèse.';

  @override
  String get moduleAudio => 'Audio des séquences';

  @override
  String get moduleAudioAucun => 'Pas encore d\'enregistrement pour ce module.';

  @override
  String modulePages(Object debut, Object fin) {
    return 'Guide du facilitateur, pages $debut à $fin';
  }

  @override
  String moduleADebut(Object minute) {
    return 'à $minute min';
  }

  @override
  String get moduleDureeInconnue => 'durée à relever';

  @override
  String get moduleEtatGroupe => 'Pour votre groupe';

  @override
  String moduleDuree(Object n) {
    return '$n minutes au total';
  }

  @override
  String get preparerTitre => 'Préparer ma séance';

  @override
  String get preparerAide =>
      'Cochez au fur et à mesure. Tout reste sur l\'appareil.';

  @override
  String get preparerApporter => 'À apporter';

  @override
  String get preparerRelire => 'À relire avant la séance';

  @override
  String get preparerLangue => 'Langue du groupe';

  @override
  String preparerPret(Object faits, Object total) {
    return '$faits sur $total prêts';
  }

  @override
  String get typeAccueil => 'Accueil';

  @override
  String get typeEvaluationDevoir => 'Retour sur le devoir';

  @override
  String get typeObjectifs => 'Objectifs';

  @override
  String get typeExpose => 'Exposé';

  @override
  String get typeBrainstorming => 'Brainstorming';

  @override
  String get typeConte => 'Conte';

  @override
  String get typeJeuDeRole => 'Jeu de rôle';

  @override
  String get typeTravauxGroupe => 'Travaux de groupe';

  @override
  String get typeBriseGlace => 'Brise-glace';

  @override
  String get typeEvaluationSession => 'Évaluation';

  @override
  String get typeDevoir => 'Devoir à la maison';

  @override
  String get typeCloture => 'Clôture';

  @override
  String get respAnimateur => 'Le facilitateur';

  @override
  String get respParticipants => 'Les parents';

  @override
  String get respLesDeux => 'Facilitateur et parents';

  @override
  String get presencesTitre => 'Liste de présence';

  @override
  String presencesCompteur(Object inscrits, Object presents) {
    return '$presents présents sur $inscrits inscrits';
  }

  @override
  String get presencesVide =>
      'Aucun parent inscrit dans ce groupe. Inscrivez le premier parent.';

  @override
  String get presencesInscrire => 'Inscrire un parent';

  @override
  String get presencesDemarrer => 'Démarrer la séance';

  @override
  String get presencesComplet =>
      'Groupe complet : le guide fixe 20 parents maximum par facilitateur.';

  @override
  String get presencesToucher => 'Touchez un parent pour le marquer présent.';

  @override
  String parentN(Object n) {
    return 'Parent $n';
  }

  @override
  String parentDetails(Object langue, Object tranche) {
    return 'Enfant $tranche ans · $langue';
  }

  @override
  String get inscriptionTitre => 'Inscrire un parent';

  @override
  String get inscriptionAide =>
      'Le numéro sert seulement à reconnaître le parent d\'une séance à l\'autre. Il est transformé dès la saisie et n\'est jamais conservé en clair.';

  @override
  String get inscriptionTelephone => 'Numéro de téléphone';

  @override
  String get inscriptionErreurTelephone =>
      'Numéro attendu : 9 chiffres commençant par 6, par exemple 6 99 00 11 22.';

  @override
  String get inscriptionSexe => 'Le parent est';

  @override
  String get sexeF => 'Une femme';

  @override
  String get sexeM => 'Un homme';

  @override
  String get inscriptionRole => 'Rôle auprès de l\'enfant';

  @override
  String get roleMere => 'Mère';

  @override
  String get rolePere => 'Père';

  @override
  String get roleGrandParent => 'Grand-parent';

  @override
  String get roleTuteur => 'Tuteur';

  @override
  String get roleAutre => 'Autre';

  @override
  String get inscriptionTranche => 'Âge de l\'enfant';

  @override
  String get inscriptionLangue => 'Langue du parent';

  @override
  String get inscriptionHandicap => 'Situation de handicap (parent ou enfant)';

  @override
  String get inscriptionValider => 'Inscrire';

  @override
  String get inscriptionSansDonneeEnfant =>
      'Aucun nom, aucune photo, aucune date de naissance.';

  @override
  String sequenceNsurM(Object n, Object total) {
    return 'Séquence $n sur $total';
  }

  @override
  String get tempsRestant => 'Temps restant';

  @override
  String get tempsDepasse => 'Temps dépassé';

  @override
  String get tempsEcouleSansDuree =>
      'Temps écoulé (durée à relever dans le guide)';

  @override
  String get sequenceSuivante => 'Séquence suivante';

  @override
  String get terminerSeance => 'Terminer la séance';

  @override
  String get precedente => 'Précédente';

  @override
  String get passer => 'Passer';

  @override
  String get pause => 'Mettre en pause';

  @override
  String get reprendre => 'Reprendre';

  @override
  String get titreARelever => 'Titre à relever dans le guide';

  @override
  String get contenuManquant => 'Texte officiel manquant — ne pas lire';

  @override
  String get contenuManquantSemantique =>
      'Contenu officiel manquant. Ne pas lire aux parents.';

  @override
  String imageAbsente(Object chemin) {
    return 'Image de la boîte à images pas encore dans le pack : $chemin';
  }

  @override
  String get finTitre => 'Fin de la séance';

  @override
  String get finCeQuiAEteFait => 'Ce qui a été fait';

  @override
  String get finFidelite => 'des séquences du module réalisées';

  @override
  String get finPresents => 'parents présents';

  @override
  String get finMesureAuto =>
      'Ces chiffres viennent du déroulé de la séance. Personne ne les a saisis.';

  @override
  String get finDevoirRevu => 'Le devoir de la séance précédente a été revu';

  @override
  String get finEvaluation => 'Évaluation du groupe';

  @override
  String finEvaluationAide(Object n) {
    return 'Part des parents qui ont bien répondu aux $n questions d\'évaluation.';
  }

  @override
  String finEvaluationValeur(Object pourcent) {
    return '$pourcent % de bonnes réponses';
  }

  @override
  String get finSignature => 'Signature du facilitateur';

  @override
  String get finSignatureAide =>
      'Le guide demande votre signature sur la liste de présence et sur le contrôle de fidélité. La mesure automatique ne la remplace pas.';

  @override
  String get finSignatureChamp => 'Nom et qualité';

  @override
  String get finSignatureExemple => 'Ex. : NGUEMO Marie, relais communautaire';

  @override
  String get finSigner => 'Signer et clôturer';

  @override
  String get finEnregistree => 'Séance signée et enregistrée sur l\'appareil.';

  @override
  String get finEnFile =>
      'Elle partira vers la plateforme dès que le réseau revient.';

  @override
  String get finCertificats => 'Certificats';

  @override
  String get finAucunPresent =>
      'Aucun parent présent : aucun certificat à examiner.';

  @override
  String finCertificatsDelivres(Object n) {
    return 'Certificats délivrés : $n';
  }

  @override
  String finCertificatsAttente(Object cycle, Object n) {
    return '$n parents n\'ont pas encore droit au certificat : le guide le réserve à ceux qui ont suivi les $cycle séances du cycle. Il leur reste des séances, ce n\'est pas un refus.';
  }

  @override
  String get finRetourAccueil => 'Retour à l\'accueil';

  @override
  String get suiviTitre => 'Tableau de bord';

  @override
  String get suiviCalculLocal => 'Calculé sur l\'appareil, sans réseau.';

  @override
  String get kpiParents => 'Parents inscrits';

  @override
  String get kpiAssiduite => 'Assiduité moyenne';

  @override
  String get kpiCompletion => 'Cycle réalisé';

  @override
  String get kpiFidelite => 'Fidélité au guide';

  @override
  String get kpiCertificats => 'Certificats';

  @override
  String get kpiAlertes => 'Alertes transmises';

  @override
  String get kpiAJour => 'Parents à jour';

  @override
  String kpiPourcent(Object n) {
    return '$n %';
  }

  @override
  String get kpiAucun => '—';

  @override
  String get suiviFrise => 'Progression du cycle';

  @override
  String get suiviAssiduiteParSeance => 'Assiduité par séance';

  @override
  String get suiviParents => 'Parents du groupe';

  @override
  String get suiviAucuneSeance => 'Aucune séance clôturée pour l\'instant.';

  @override
  String parentSeances(Object suivies, Object tenues) {
    return '$suivies séances sur $tenues';
  }

  @override
  String get parentCertifie => 'Certifié';

  @override
  String get parentAJour => 'À jour';

  @override
  String parentManquees(Object n) {
    return 'Absences : $n';
  }

  @override
  String get parentModulesSuivis => 'Modules suivis';

  @override
  String get parentConfidentialite =>
      'Aucune donnée sur l\'enfant n\'est enregistrée, hormis la tranche d\'âge.';

  @override
  String get parentSeancesSuivies => 'Séances suivies';

  @override
  String get parentPresence => 'Présence';

  @override
  String get envoiTitre => 'Envoi des données';

  @override
  String envoiAlertesAttente(Object n) {
    return 'Alertes en attente d\'envoi : $n';
  }

  @override
  String get envoiMaintenant => 'Envoyer maintenant';

  @override
  String get envoiEnCours => 'Envoi en cours…';

  @override
  String envoiReussi(Object n) {
    return 'Envoyé : $n séances reçues par la plateforme.';
  }

  @override
  String get envoiRien => 'Rien à envoyer.';

  @override
  String get envoiHorsLigne =>
      'Pas de réseau. Les séances restent sur l\'appareil et partiront plus tard.';

  @override
  String envoiRefuse(Object detail) {
    return 'La plateforme a refusé le paquet ($detail). Rien n\'est perdu.';
  }

  @override
  String get envoiAuto =>
      'L\'envoi se fait tout seul dès que le réseau revient.';

  @override
  String get envoiSansReseau => 'Pas de réseau du tout ?';

  @override
  String get envoiFichier => 'Partager le fichier';

  @override
  String envoiFichierFait(Object chemin) {
    return 'Fichier prêt : $chemin';
  }

  @override
  String get envoiQr => 'Montrer le QR code';

  @override
  String get envoiQrTitre => 'Paquet en QR code';

  @override
  String envoiQrN(Object i, Object n) {
    return 'Code $i sur $n';
  }

  @override
  String get envoiQrAide =>
      'Le superviseur scanne chaque code, dans n\'importe quel ordre.';

  @override
  String get envoiSuivant => 'Code suivant';

  @override
  String get envoiIdempotent =>
      'Un paquet envoyé deux fois ne crée aucun doublon.';

  @override
  String get envoiJournal => 'Derniers envois';

  @override
  String get envoiAdresse => 'Adresse de la plateforme';

  @override
  String get canalReseau => 'Réseau';

  @override
  String get canalFichier => 'Fichier';

  @override
  String get canalQr => 'QR code';

  @override
  String get reglagesTitre => 'Réglages';

  @override
  String get reglagesLangue => 'Langue de l\'application';

  @override
  String get reglagesDemo => 'Démonstration';

  @override
  String get reglagesDemoActive =>
      'Les données de démonstration sont chargées.';

  @override
  String reglagesAPropos(Object version) {
    return 'TOKAM Terrain $version. Fonctionne entièrement hors ligne. Aucune donnée identifiant un enfant.';
  }

  @override
  String get alerteTitre => 'Signaler une situation';

  @override
  String get alerteConsigne =>
      'Si un enfant est en danger, alertez d\'abord une personne : centre social, police ou centre de santé. L\'application ne répond jamais seule.';

  @override
  String get alerteNiveau => 'Gravité';

  @override
  String get alerteDanger => 'Danger immédiat';

  @override
  String get alertePreoccupation => 'Préoccupation';

  @override
  String get alerteDestinataire => 'J\'ai alerté';

  @override
  String get destCentreSocial => 'Le centre social';

  @override
  String get destPolice => 'La police ou la gendarmerie';

  @override
  String get destSante => 'Le centre de santé';

  @override
  String get alerteEnregistrer => 'Enregistrer l\'alerte';

  @override
  String get alerteEnregistree =>
      'Alerte enregistrée. Elle est comptée dans le suivi, sans aucun détail.';

  @override
  String get alerteSansDetail =>
      'Aucun détail n\'est enregistré : ni nom, ni description.';

  @override
  String get groupeTitre => 'Nouveau groupe';

  @override
  String get groupeNom => 'Nom du groupe';

  @override
  String get groupeNomExemple => 'Ex. : Foto — groupe 2';

  @override
  String get groupeCommune => 'Commune';

  @override
  String get groupeLangue => 'Langue du groupe';

  @override
  String get groupeCreer => 'Créer le groupe';

  @override
  String journalSeances(Object n) {
    return '$n séances';
  }

  @override
  String get connexionTitre => 'Connexion';

  @override
  String get connexionIntro =>
      'Connectez-vous avec le compte relais créé par votre superviseur. Ensuite, l’application fonctionne sans réseau.';

  @override
  String get connexionIdentifiant => 'E-mail ou téléphone';

  @override
  String get connexionMotDePasse => 'Mot de passe';

  @override
  String get connexionValider => 'Se connecter';

  @override
  String get connexionEnCours => 'Connexion…';

  @override
  String get connexionCode => 'Activer avec un code';

  @override
  String get connexionDemo => 'Découvrir en démonstration';

  @override
  String get connexionExplorer => 'Explorer sans réseau';

  @override
  String get connexionPremiere =>
      'La première connexion demande du réseau. Ensuite, tout fonctionne hors ligne.';

  @override
  String get connexionErreurIdentifiants =>
      'Identifiant ou mot de passe incorrect.';

  @override
  String get connexionErreurLimite =>
      'Trop de tentatives. Réessayez dans 15 minutes.';

  @override
  String get connexionErreurDesactive =>
      'Ce compte est désactivé. Contactez votre superviseur.';

  @override
  String get connexionErreurRole => 'Ce compte n’est pas un compte relais.';

  @override
  String get connexionErreurCode =>
      'Code inconnu ou expiré. Demandez un nouveau code à votre superviseur.';

  @override
  String get connexionErreurHorsLigne =>
      'Pas de réseau. Rapprochez-vous d’une zone couverte, ou explorez la démonstration sans réseau.';

  @override
  String get connexionErreurServeur =>
      'La plateforme ne répond pas. Réessayez plus tard.';

  @override
  String get codeTitre => 'Code d’activation';

  @override
  String get codeIntro =>
      'Saisissez le code remis par votre superviseur. Il est valable 48 heures et ne sert qu’une fois.';

  @override
  String get codeChamp => 'Code';

  @override
  String get codeValider => 'Activer';

  @override
  String get codeDemoAide =>
      'Code de démonstration pré-rempli : il relie ce téléphone à l’espace de démonstration Menoua.';

  @override
  String get pinCreerTitre => 'Choisissez un code secret';

  @override
  String get pinCreerIntro =>
      '4 à 6 chiffres. Il protège les données des parents si le téléphone est prêté.';

  @override
  String get pinConfirmerTitre => 'Confirmez le code secret';

  @override
  String get pinDifferent => 'Les deux codes sont différents. Recommencez.';

  @override
  String get pinTitre => 'Code secret';

  @override
  String pinBonjour(String nom) {
    return 'Bonjour, $nom';
  }

  @override
  String get pinFaux => 'Code incorrect.';

  @override
  String pinAttendre(int secondes) {
    return 'Trop d’essais. Patientez $secondes secondes.';
  }

  @override
  String get pinOublie => 'Code oublié ? Se reconnecter';

  @override
  String get pinValider => 'Valider';

  @override
  String get pinEffacer => 'Effacer';

  @override
  String get compteTitre => 'Mon compte';

  @override
  String compteEspace(String espace) {
    return 'Espace : $espace';
  }

  @override
  String get compteDemo => 'Espace de démonstration';

  @override
  String get compteSansCompte =>
      'Démonstration sans compte : les séances restent sur ce téléphone.';

  @override
  String get compteSeConnecter => 'Se connecter';

  @override
  String get compteDeconnexion => 'Se déconnecter';

  @override
  String get compteDeconnexionAide =>
      'Les séances sont d’abord envoyées, puis les données des parents sont effacées de ce téléphone.';

  @override
  String compteEnAttente(int n) {
    return '$n séance(s) n’ont pas pu être envoyées. Si vous vous déconnectez maintenant, elles seront perdues.';
  }

  @override
  String get compteDeconnecterQuandMeme => 'Se déconnecter quand même';

  @override
  String get compteAnnuler => 'Annuler';

  @override
  String get envoiNonConnecte => 'Connectez-vous pour envoyer vos séances.';

  @override
  String get envoiCleRefusee =>
      'Ce téléphone a été déconnecté par la plateforme. Reconnectez-vous pour envoyer.';

  @override
  String get envoiCompteDesactive =>
      'Votre compte est désactivé. Contactez votre superviseur.';
}
