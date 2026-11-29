// ignore: unused_import
import 'package:intl/intl.dart' as intl;
import 'app_localizations.dart';

// ignore_for_file: type=lint

/// The translations for English (`en`).
class AppLocalizationsEn extends AppLocalizations {
  AppLocalizationsEn([String locale = 'en']) : super(locale);

  @override
  String get appTitre => 'TOKAM Field';

  @override
  String get splashDevise => 'Talk to them.';

  @override
  String get splashSousTitre => 'Positive parenting — MINPROFF · UNICEF';

  @override
  String get navAccueil => 'Home';

  @override
  String get navCours => 'Course';

  @override
  String get navSuivi => 'Progress';

  @override
  String get navEnvoi => 'Sync';

  @override
  String get demoBandeau => 'Demonstration data';

  @override
  String get horsLigne => 'Works without network';

  @override
  String get ecouter => 'Listen';

  @override
  String ecouterEn(Object langue) {
    return 'Listen in $langue';
  }

  @override
  String get audioIndisponible =>
      'Recording not yet available in this language.';

  @override
  String get audioEnCours => 'Playing';

  @override
  String get arreter => 'Stop';

  @override
  String get fermer => 'Close';

  @override
  String get enregistrer => 'Save';

  @override
  String get oui => 'Yes';

  @override
  String get non => 'No';

  @override
  String get nonDit => 'Does not know';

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
  String get languePcm => 'Cameroonian Pidgin';

  @override
  String get langueYbb => 'Yemba';

  @override
  String get accueilBonjour => 'Hello';

  @override
  String get accueilGroupe => 'Your group';

  @override
  String get accueilProchaineSeance => 'Next session';

  @override
  String get accueilCommencer => 'Start the session';

  @override
  String get accueilPreparer => 'Prepare my session';

  @override
  String accueilProgression(Object faits, Object total) {
    return '$faits of $total modules completed';
  }

  @override
  String accueilParents(Object n) {
    return '$n parents registered';
  }

  @override
  String get accueilAucunGroupe => 'No group on this device';

  @override
  String get accueilAucunGroupeAide =>
      'Create your parents\' group, or load the demonstration to discover the app.';

  @override
  String get accueilCreerGroupe => 'Create a group';

  @override
  String get accueilInstallerDemo => 'Load the demonstration';

  @override
  String get accueilDemoExplication =>
      'Two groups in Menoua with sessions already held. Fictitious data, always labelled as such.';

  @override
  String get accueilCycleTermine =>
      'Cycle complete: every module has been held.';

  @override
  String get accueilChangerGroupe => 'Change group';

  @override
  String get accueilSignaler => 'Report a serious situation';

  @override
  String get accueilReglages => 'Settings';

  @override
  String get accueilModuleIndisponible =>
      'This module is not transcribed in the app yet.';

  @override
  String syncEnAttente(int n) {
    String _temp0 = intl.Intl.pluralLogic(
      n,
      locale: localeName,
      other: '$n sessions waiting to be sent',
      one: '1 session waiting to be sent',
      zero: 'Nothing waiting to be sent',
    );
    return '$_temp0';
  }

  @override
  String get syncAJour => 'Everything is sent';

  @override
  String get coursTitre => 'Course space';

  @override
  String get coursSousTitre => 'The facilitator\'s guide, module by module';

  @override
  String get etatNonCommence => 'Not started';

  @override
  String get etatEnCours => 'In progress';

  @override
  String get etatTermine => 'Completed';

  @override
  String get coursATranscrire => 'Content being transcribed';

  @override
  String coursSequences(Object n) {
    return '$n sequences';
  }

  @override
  String get coursIllisible => 'Unreadable module file';

  @override
  String get coursHorsCycle => 'Additional session';

  @override
  String get moduleObjectifs => 'Objectives';

  @override
  String get moduleMessagesCles => 'Key messages';

  @override
  String get moduleSlogan => 'Slogan';

  @override
  String get moduleDeroule => 'Minute-by-minute plan';

  @override
  String get moduleMateriel => 'Materials and visual tools';

  @override
  String get moduleAucunMateriel =>
      'The guide lists no materials for this module.';

  @override
  String get moduleDevoir => 'Homework';

  @override
  String get moduleEvaluation => 'Evaluation questions';

  @override
  String get moduleVoix => 'Parents\' voices';

  @override
  String get moduleVoixAide =>
      'Answers from the guide recorded by a native speaker. No synthetic voice.';

  @override
  String get moduleAudio => 'Sequence audio';

  @override
  String get moduleAudioAucun => 'No recording for this module yet.';

  @override
  String modulePages(Object debut, Object fin) {
    return 'Facilitator\'s guide, pages $debut to $fin';
  }

  @override
  String moduleADebut(Object minute) {
    return 'at $minute min';
  }

  @override
  String get moduleDureeInconnue => 'duration to be read from the guide';

  @override
  String get moduleEtatGroupe => 'For your group';

  @override
  String moduleDuree(Object n) {
    return '$n minutes in total';
  }

  @override
  String get preparerTitre => 'Prepare my session';

  @override
  String get preparerAide => 'Tick as you go. Everything stays on the device.';

  @override
  String get preparerApporter => 'To bring';

  @override
  String get preparerRelire => 'To read again before the session';

  @override
  String get preparerLangue => 'Group language';

  @override
  String preparerPret(Object faits, Object total) {
    return '$faits of $total ready';
  }

  @override
  String get typeAccueil => 'Welcome';

  @override
  String get typeEvaluationDevoir => 'Homework review';

  @override
  String get typeObjectifs => 'Objectives';

  @override
  String get typeExpose => 'Talk';

  @override
  String get typeBrainstorming => 'Brainstorming';

  @override
  String get typeConte => 'Story';

  @override
  String get typeJeuDeRole => 'Role play';

  @override
  String get typeTravauxGroupe => 'Group work';

  @override
  String get typeBriseGlace => 'Icebreaker';

  @override
  String get typeEvaluationSession => 'Evaluation';

  @override
  String get typeDevoir => 'Homework';

  @override
  String get typeCloture => 'Closing';

  @override
  String get respAnimateur => 'The facilitator';

  @override
  String get respParticipants => 'The parents';

  @override
  String get respLesDeux => 'Facilitator and parents';

  @override
  String get presencesTitre => 'Attendance sheet';

  @override
  String presencesCompteur(Object inscrits, Object presents) {
    return '$presents present out of $inscrits registered';
  }

  @override
  String get presencesVide =>
      'No parent registered in this group. Register the first parent.';

  @override
  String get presencesInscrire => 'Register a parent';

  @override
  String get presencesDemarrer => 'Start the session';

  @override
  String get presencesComplet =>
      'Group full: the guide sets a maximum of 20 parents per facilitator.';

  @override
  String get presencesToucher => 'Tap a parent to mark them present.';

  @override
  String parentN(Object n) {
    return 'Parent $n';
  }

  @override
  String parentDetails(Object langue, Object tranche) {
    return 'Child $tranche years · $langue';
  }

  @override
  String get inscriptionTitre => 'Register a parent';

  @override
  String get inscriptionAide =>
      'The number is only used to recognise the parent from one session to the next. It is transformed as soon as it is typed and never kept in clear.';

  @override
  String get inscriptionTelephone => 'Phone number';

  @override
  String get inscriptionErreurTelephone =>
      'Expected: 9 digits starting with 6, for example 6 99 00 11 22.';

  @override
  String get inscriptionSexe => 'The parent is';

  @override
  String get sexeF => 'A woman';

  @override
  String get sexeM => 'A man';

  @override
  String get inscriptionRole => 'Role with the child';

  @override
  String get roleMere => 'Mother';

  @override
  String get rolePere => 'Father';

  @override
  String get roleGrandParent => 'Grandparent';

  @override
  String get roleTuteur => 'Guardian';

  @override
  String get roleAutre => 'Other';

  @override
  String get inscriptionTranche => 'Child\'s age';

  @override
  String get inscriptionLangue => 'Parent\'s language';

  @override
  String get inscriptionHandicap => 'Disability (parent or child)';

  @override
  String get inscriptionValider => 'Register';

  @override
  String get inscriptionSansDonneeEnfant =>
      'No name, no photo, no date of birth.';

  @override
  String sequenceNsurM(Object n, Object total) {
    return 'Sequence $n of $total';
  }

  @override
  String get tempsRestant => 'Time left';

  @override
  String get tempsDepasse => 'Time exceeded';

  @override
  String get tempsEcouleSansDuree =>
      'Time elapsed (duration to be read from the guide)';

  @override
  String get sequenceSuivante => 'Next sequence';

  @override
  String get terminerSeance => 'End the session';

  @override
  String get precedente => 'Previous';

  @override
  String get passer => 'Skip';

  @override
  String get pause => 'Pause';

  @override
  String get reprendre => 'Resume';

  @override
  String get titreARelever => 'Title to be read from the guide';

  @override
  String get contenuManquant => 'Official text missing — do not read';

  @override
  String get contenuManquantSemantique =>
      'Official content missing. Do not read to parents.';

  @override
  String imageAbsente(Object chemin) {
    return 'Picture-box image not in the pack yet: $chemin';
  }

  @override
  String get finTitre => 'End of session';

  @override
  String get finCeQuiAEteFait => 'What was done';

  @override
  String get finFidelite => 'of the module\'s sequences carried out';

  @override
  String get finPresents => 'parents present';

  @override
  String get finMesureAuto =>
      'These figures come from how the session ran. Nobody typed them.';

  @override
  String get finDevoirRevu => 'Last session\'s homework was reviewed';

  @override
  String get finEvaluation => 'Group evaluation';

  @override
  String finEvaluationAide(Object n) {
    return 'Share of parents who answered the $n evaluation questions correctly.';
  }

  @override
  String finEvaluationValeur(Object pourcent) {
    return '$pourcent % correct answers';
  }

  @override
  String get finSignature => 'Facilitator\'s signature';

  @override
  String get finSignatureAide =>
      'The guide asks for your signature on the attendance sheet and the fidelity check. Automatic measurement does not replace it.';

  @override
  String get finSignatureChamp => 'Name and role';

  @override
  String get finSignatureExemple => 'E.g. NGUEMO Marie, community relay';

  @override
  String get finSigner => 'Sign and close';

  @override
  String get finEnregistree => 'Session signed and saved on the device.';

  @override
  String get finEnFile =>
      'It will go to the platform as soon as the network is back.';

  @override
  String get finCertificats => 'Certificates';

  @override
  String get finAucunPresent => 'No parent present: no certificate to review.';

  @override
  String finCertificatsDelivres(Object n) {
    return 'Certificates issued: $n';
  }

  @override
  String finCertificatsAttente(Object cycle, Object n) {
    return '$n parents are not yet entitled to the certificate: the guide reserves it for those who attended all $cycle sessions of the cycle. They still have sessions to attend; this is not a refusal.';
  }

  @override
  String get finRetourAccueil => 'Back to home';

  @override
  String get suiviTitre => 'Dashboard';

  @override
  String get suiviCalculLocal => 'Computed on the device, without network.';

  @override
  String get kpiParents => 'Registered parents';

  @override
  String get kpiAssiduite => 'Average attendance';

  @override
  String get kpiCompletion => 'Cycle completed';

  @override
  String get kpiFidelite => 'Fidelity to the guide';

  @override
  String get kpiCertificats => 'Certificates';

  @override
  String get kpiAlertes => 'Alerts passed on';

  @override
  String get kpiAJour => 'Parents on track';

  @override
  String kpiPourcent(Object n) {
    return '$n %';
  }

  @override
  String get kpiAucun => '—';

  @override
  String get suiviFrise => 'Cycle progress';

  @override
  String get suiviAssiduiteParSeance => 'Attendance per session';

  @override
  String get suiviParents => 'Parents in the group';

  @override
  String get suiviAucuneSeance => 'No closed session yet.';

  @override
  String parentSeances(Object suivies, Object tenues) {
    return '$suivies sessions of $tenues';
  }

  @override
  String get parentCertifie => 'Certified';

  @override
  String get parentAJour => 'On track';

  @override
  String parentManquees(Object n) {
    return 'Missed: $n';
  }

  @override
  String get parentModulesSuivis => 'Modules attended';

  @override
  String get parentConfidentialite =>
      'No data about the child is recorded, apart from the age bracket.';

  @override
  String get parentSeancesSuivies => 'Sessions attended';

  @override
  String get parentPresence => 'Attendance';

  @override
  String get envoiTitre => 'Sending data';

  @override
  String envoiAlertesAttente(Object n) {
    return 'Alerts waiting to be sent: $n';
  }

  @override
  String get envoiMaintenant => 'Send now';

  @override
  String get envoiEnCours => 'Sending…';

  @override
  String envoiReussi(Object n) {
    return 'Sent: $n sessions received by the platform.';
  }

  @override
  String get envoiRien => 'Nothing to send.';

  @override
  String get envoiHorsLigne =>
      'No network. Sessions stay on the device and will leave later.';

  @override
  String envoiRefuse(Object detail) {
    return 'The platform refused the packet ($detail). Nothing is lost.';
  }

  @override
  String get envoiAuto =>
      'Sending happens by itself as soon as the network is back.';

  @override
  String get envoiSansReseau => 'No network at all?';

  @override
  String get envoiFichier => 'Share the file';

  @override
  String envoiFichierFait(Object chemin) {
    return 'File ready: $chemin';
  }

  @override
  String get envoiQr => 'Show the QR code';

  @override
  String get envoiQrTitre => 'Packet as QR code';

  @override
  String envoiQrN(Object i, Object n) {
    return 'Code $i of $n';
  }

  @override
  String get envoiQrAide => 'The supervisor scans each code, in any order.';

  @override
  String get envoiSuivant => 'Next code';

  @override
  String get envoiIdempotent => 'A packet sent twice creates no duplicate.';

  @override
  String get envoiJournal => 'Latest sends';

  @override
  String get envoiAdresse => 'Platform address';

  @override
  String get canalReseau => 'Network';

  @override
  String get canalFichier => 'File';

  @override
  String get canalQr => 'QR code';

  @override
  String get reglagesTitre => 'Settings';

  @override
  String get reglagesLangue => 'App language';

  @override
  String get reglagesDemo => 'Demonstration';

  @override
  String get reglagesDemoActive => 'Demonstration data is loaded.';

  @override
  String reglagesAPropos(Object version) {
    return 'TOKAM Field $version. Works fully offline. No data identifying a child.';
  }

  @override
  String get alerteTitre => 'Report a situation';

  @override
  String get alerteConsigne =>
      'If a child is in danger, first alert a person: social centre, police or health centre. The app never answers on its own.';

  @override
  String get alerteNiveau => 'Severity';

  @override
  String get alerteDanger => 'Immediate danger';

  @override
  String get alertePreoccupation => 'Concern';

  @override
  String get alerteDestinataire => 'I alerted';

  @override
  String get destCentreSocial => 'The social centre';

  @override
  String get destPolice => 'The police or gendarmerie';

  @override
  String get destSante => 'The health centre';

  @override
  String get alerteEnregistrer => 'Save the alert';

  @override
  String get alerteEnregistree =>
      'Alert saved. It is counted in the follow-up, without any detail.';

  @override
  String get alerteSansDetail =>
      'No detail is recorded: no name, no description.';

  @override
  String get groupeTitre => 'New group';

  @override
  String get groupeNom => 'Group name';

  @override
  String get groupeNomExemple => 'E.g. Foto — group 2';

  @override
  String get groupeCommune => 'Commune';

  @override
  String get groupeLangue => 'Group language';

  @override
  String get groupeCreer => 'Create the group';

  @override
  String journalSeances(Object n) {
    return '$n sessions';
  }

  @override
  String get connexionTitre => 'Sign in';

  @override
  String get connexionIntro =>
      'Sign in with the facilitator account your supervisor created. After that, the app works without a network.';

  @override
  String get connexionIdentifiant => 'Email or phone';

  @override
  String get connexionMotDePasse => 'Password';

  @override
  String get connexionValider => 'Sign in';

  @override
  String get connexionEnCours => 'Signing in…';

  @override
  String get connexionCode => 'Activate with a code';

  @override
  String get connexionDemo => 'Explore the demonstration';

  @override
  String get connexionExplorer => 'Explore without network';

  @override
  String get connexionPremiere =>
      'The first sign-in needs a network. After that, everything works offline.';

  @override
  String get connexionErreurIdentifiants => 'Incorrect identifier or password.';

  @override
  String get connexionErreurLimite =>
      'Too many attempts. Try again in 15 minutes.';

  @override
  String get connexionErreurDesactive =>
      'This account is disabled. Contact your supervisor.';

  @override
  String get connexionErreurRole => 'This is not a facilitator account.';

  @override
  String get connexionErreurCode =>
      'Unknown or expired code. Ask your supervisor for a new one.';

  @override
  String get connexionErreurHorsLigne =>
      'No network. Move to an area with coverage, or explore the demonstration offline.';

  @override
  String get connexionErreurServeur =>
      'The platform is not responding. Try again later.';

  @override
  String get codeTitre => 'Activation code';

  @override
  String get codeIntro =>
      'Enter the code your supervisor gave you. It is valid for 48 hours and works only once.';

  @override
  String get codeChamp => 'Code';

  @override
  String get codeValider => 'Activate';

  @override
  String get codeDemoAide =>
      'Demonstration code pre-filled: it links this phone to the Menoua demonstration workspace.';

  @override
  String get pinCreerTitre => 'Choose a secret code';

  @override
  String get pinCreerIntro =>
      '4 to 6 digits. It protects parents’ data if the phone is lent.';

  @override
  String get pinConfirmerTitre => 'Confirm the secret code';

  @override
  String get pinDifferent => 'The two codes differ. Start again.';

  @override
  String get pinTitre => 'Secret code';

  @override
  String pinBonjour(String nom) {
    return 'Hello, $nom';
  }

  @override
  String get pinFaux => 'Wrong code.';

  @override
  String pinAttendre(int secondes) {
    return 'Too many attempts. Wait $secondes seconds.';
  }

  @override
  String get pinOublie => 'Forgot the code? Sign in again';

  @override
  String get pinValider => 'Confirm';

  @override
  String get pinEffacer => 'Delete';

  @override
  String get compteTitre => 'My account';

  @override
  String compteEspace(String espace) {
    return 'Workspace: $espace';
  }

  @override
  String get compteDemo => 'Demonstration workspace';

  @override
  String get compteSansCompte =>
      'Demonstration without an account: sessions stay on this phone.';

  @override
  String get compteSeConnecter => 'Sign in';

  @override
  String get compteDeconnexion => 'Sign out';

  @override
  String get compteDeconnexionAide =>
      'Sessions are sent first, then parents’ data is erased from this phone.';

  @override
  String compteEnAttente(int n) {
    return '$n session(s) could not be sent. If you sign out now, they will be lost.';
  }

  @override
  String get compteDeconnecterQuandMeme => 'Sign out anyway';

  @override
  String get compteAnnuler => 'Cancel';

  @override
  String get envoiNonConnecte => 'Sign in to send your sessions.';

  @override
  String get envoiCleRefusee =>
      'This phone was signed out by the platform. Sign in again to send.';

  @override
  String get envoiCompteDesactive =>
      'Your account is disabled. Contact your supervisor.';
}
