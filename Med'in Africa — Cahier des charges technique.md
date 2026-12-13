# Med'in Africa — Cahier des charges technique

Dec 8, 2026 · @SBF

## Contexte, objectifs et périmètre

Ce cahier des charges définit ce qu'Agence WebPlus doit livrer pour Med'in Africa : un site public et une plateforme de téléconsultation gratuite, avec une IA médicale MedGemma 2. La mise en production du pilote est prévue en septembre 2027, dans 2 pays africains francophones.

**Objectifs mesurables du pilote**

- 150 médecins vérifiés inscrits, 5 000 consultations réalisées.
- Délai médian entre la demande du patient et la consultation : moins de 48 heures.
- Consultation réussie en audio seul avec une connexion 3G instable (débit de 64 kbit/s).
- Aucune donnée de santé accessible sans authentification ni journalisation.

**Périmètre**

| Composant | Inclus dans la v1 | Hors v1 |
| --- | --- | --- |
| Site public (medinafrica.org) | Présentation, inscription médecin, annuaire, blog, dons, presse | Boutique, forum |
| Application patient (PWA web + WhatsApp) | Recherche, rendez-vous, téléconsultation, dossier, vérification de médicament | Application native iOS et Android (v2) |
| Espace médecin (PWA) | Profil, agenda, consultations, assistant IA, ordonnances | Facturation (la plateforme est gratuite) |
| Back-office | Vérification des médecins, modération, signalements, statistiques d'impact | Gestion de la paie des bénévoles |
| Services IA | Triage, résumé, aide à la décision, imagerie, analyse d'emballage | Diagnostic autonome, interdit par principe |
| Canaux SMS, WhatsApp, USSD | SMS et WhatsApp | USSD (v2, selon les accords avec les opérateurs) |

**Principes de conception imposés** : gratuité totale, médecin dans la boucle pour toute sortie de l'IA, priorité au mobile et à la faible connexion, code source ouvert (licence AGPL-3.0 recommandée), aucune dépendance logicielle payante non remplaçable.

## Utilisateurs, rôles et droits

La plateforme compte 7 rôles. Un utilisateur peut cumuler plusieurs rôles (un médecin peut aussi être patient). Les droits sont attribués par rôle et par pays (RBAC à périmètre géographique).

| Rôle | Peut faire | Ne peut pas faire |
| --- | --- | --- |
| Visiteur | Lire le site, consulter l'annuaire public, vérifier un médicament | Voir une donnée patient |
| Patient | Créer un compte, prendre rendez-vous, consulter, gérer son dossier et ses consentements, signaler un médicament suspect | Voir le dossier d'un autre patient |
| Aidant | Agir pour un proche (enfant, parent âgé) avec un consentement enregistré | Agir sans lien déclaré et validé |
| Médecin (en attente) | Compléter son profil et déposer ses justificatifs | Consulter avant validation |
| Médecin vérifié | Gérer son agenda, consulter, prescrire, utiliser l'assistant IA, lire le dossier de ses patients pendant la prise en charge | Lire les dossiers hors prise en charge, hors accès d'urgence tracé |
| Vérificateur pays | Valider ou refuser les médecins et traiter les signalements de médicaments pour son pays | Lire le contenu médical des consultations |
| Administrateur | Gérer les contenus, les paramètres, les comptes et les statistiques anonymisées | Lire les données de santé nominatives sans procédure tracée |

**Règles transverses**

- Authentification forte (TOTP ou code SMS) obligatoire pour les médecins, les vérificateurs et les administrateurs.
- Accès d'urgence (« bris de glace ») : possible pour un médecin, avec un motif obligatoire, journalisé et revu par le comité médical.
- Toute lecture d'une donnée de santé est journalisée : qui, quoi, quand, pourquoi.

## Site public

Le site public sert trois publics : les patients qui cherchent un médecin, les médecins qui veulent s'inscrire, et les bailleurs qui évaluent le projet. Il est généré en rendu statique (SSG) avec le même framework que la plateforme, pour un chargement rapide et un bon référencement.

| Page | Contenu | Exigences particulières |
| --- | --- | --- |
| Accueil | Mission, chiffres d'impact en direct, « Trouver un médecin », « Vérifier un médicament », « Je suis médecin » | Moins de 150 Ko au premier chargement |
| Trouver un médecin | Annuaire public : spécialité, pays, langue, disponibilité | Fiche médecin indexable (schéma Physician) |
| Fiche médecin | Photo, spécialités, langues, Ordre d'inscription, badge « vérifié », bouton de rendez-vous | URL lisible : /medecin/pays/specialite/nom |
| Je suis médecin | Bénévolat, charte éthique, étapes de vérification, formulaire d'inscription | Envoi des justificatifs chiffré |
| Vérifier un médicament | Saisie ou scan du code, prise de photo, signalement | Fonctionne sans compte |
| Comment ça marche | Parcours patient en 4 étapes, rôle de l'IA expliqué simplement | Mention claire : l'IA ne remplace pas le médecin |
| Impact et transparence | Tableau de bord public, rapports annuels, comptes, gouvernance | Données agrégées et anonymisées uniquement |
| Partenaires et bailleurs | Logos, conventions, appel à partenariat | Formulaire de contact dédié |
| Faire un don | Don ponctuel ou mensuel, reçu fiscal automatique | Prestataire de dons spécialisé associatif |
| Blog santé | Prévention, alertes, actualités, validés par le comité médical | Auteur médecin affiché sur chaque article |
| Pages légales | Mentions légales, confidentialité, CGU, charte IA, cookies | Versionnées, avec la date d'effet |

**SEO et visibilité dans les moteurs d'IA**

- Balises hreflang pour chaque langue, plan du site XML par langue et par pays.
- Données structurées : NGO, MedicalOrganization, Physician, MedicalWebPage, FAQPage.
- Contenus santé signés par un médecin, avec sources et date de révision (critères E-E-A-T de Google pour la santé).
- Mots-clés cibles : « médecin en ligne gratuit + pays », « téléconsultation gratuite », « vérifier un médicament ».
- Campagnes Google Ad Grants dès l'obtention du statut d'ONG.

## Plateforme : fonctionnalités

Les exigences sont numérotées pour la recette. Priorité : **M** = indispensable au pilote, **S** = souhaitable au pilote, **C** = après le pilote.

### Espace patient

| ID | Exigence | Priorité |
| --- | --- | --- |
| PAT-01 | Inscription par numéro de téléphone et code SMS (OTP), l'e-mail est facultatif | M |
| PAT-02 | Consentement au traitement des données et à l'usage de l'IA, séparés, révocables | M |
| PAT-03 | Recherche de médecin par spécialité, langue, pays, disponibilité immédiate | M |
| PAT-04 | Pré-triage guidé par l'IA avant le rendez-vous, avec orientation immédiate vers les urgences si signe d'alerte | M |
| PAT-05 | Prise, report et annulation de rendez-vous ; file d'attente « premier médecin disponible » | M |
| PAT-06 | Rappels par SMS et WhatsApp (24 h et 1 h avant) | M |
| PAT-07 | Téléconsultation vidéo, bascule automatique en audio, puis en messagerie si la connexion chute | M |
| PAT-08 | Envoi de photos et de documents (analyses, radios) avant ou pendant la consultation | M |
| PAT-09 | Dossier médical : antécédents, allergies, traitements, comptes rendus, ordonnances | M |
| PAT-10 | Téléchargement de l'ordonnance en PDF signé avec QR code vérifiable par le pharmacien | M |
| PAT-11 | Orientation vers le centre de santé ou la pharmacie la plus proche (carte hors ligne) | S |
| PAT-12 | Profils de proches gérés par un aidant | S |
| PAT-13 | Avis sur la consultation (note et commentaire modéré) | S |
| PAT-14 | Export et suppression de son dossier à sa demande | M |

### Espace médecin

| ID | Exigence | Priorité |
| --- | --- | --- |
| MED-01 | Inscription avec dépôt du diplôme, de l'inscription à l'Ordre et d'une pièce d'identité | M |
| MED-02 | Suivi du statut de vérification (en attente, entretien, validé, refusé avec motif) | M |
| MED-03 | Profil public : spécialités, langues, pays d'exercice, présentation | M |
| MED-04 | Agenda : créneaux bénévoles récurrents, fuseaux horaires, statut « disponible maintenant » | M |
| MED-05 | Salle d'attente virtuelle avec le résumé du pré-triage et le niveau d'urgence | M |
| MED-06 | Consultation : vidéo ou audio, notes structurées (motif, examen, diagnostic, conduite à tenir) | M |
| MED-07 | Assistant IA intégré dans la consultation (section MedGemma 2) | M |
| MED-08 | Ordonnance numérique depuis une base de médicaments par pays, avec alerte d'interaction et de dosage | M |
| MED-09 | Orientation vers un spécialiste de la plateforme ou un centre physique | S |
| MED-10 | Demande d'avis à un confrère (télé-expertise asynchrone) | S |
| MED-11 | Statistiques personnelles : consultations, heures données, attestation de bénévolat | S |

### Back-office

| ID | Exigence | Priorité |
| --- | --- | --- |
| ADM-01 | File de vérification des médecins par pays, avec visio d'entretien et historique des décisions | M |
| ADM-02 | Gestion des référentiels : pays, spécialités, langues, médicaments, centres de santé | M |
| ADM-03 | File des signalements de médicaments suspects, avec export vers l'autorité nationale | M |
| ADM-04 | Modération des avis et des contenus du blog | M |
| ADM-05 | Tableau de bord d'impact anonymisé : consultations, délais, pays, urgences orientées | M |
| ADM-06 | Journal d'audit consultable et exportable | M |
| ADM-07 | Suivi de la qualité de l'IA : suggestions acceptées, modifiées, rejetées par les médecins | M |
| ADM-08 | Gestion des campagnes de SMS (prévention, alertes sanitaires) | C |

## Module IA MedGemma 2

L'IA est un service interne, appelé uniquement par l'API de la plateforme, jamais directement par le navigateur. Elle produit des suggestions que le médecin accepte, modifie ou rejette. Google a publié MedGemma 2 en décembre 2026, en deux tailles : 26B MoE (environ 58 Go de mémoire) et E4B (environ 18 Go, utilisable hors ligne). Le modèle appelle des outils (requêtes FHIR, calculs cliniques) et cite les sources qu'on lui fournit ([Google Research](https://research.google/blog/introducing-medgemma-2-our-most-capable-open-model-for-health-ai-developers/), [AI Weekly](https://aiweekly.co/alerts/google-releases-medgemma-2-open-models-for-clinical-agents)).

| ID | Cas d'usage | Entrée | Sortie | Garde-fou |
| --- | --- | --- | --- | --- |
| IA-01 | Pré-triage patient | Réponses au questionnaire, âge, sexe, antécédents | Niveau d'urgence (1 à 4), résumé pour le médecin | Règles d'alerte codées en dur, exécutées avant le modèle et prioritaires sur lui |
| IA-02 | Résumé clinique | Dossier FHIR du patient | Synthèse de 10 lignes avec liens vers les pièces | Affiché comme « brouillon IA » |
| IA-03 | Aide à la décision | Question du médecin + contexte du patient | Réponse citant les recommandations OMS et nationales indexées | Pas de réponse sans source ; sources cliquables |
| IA-04 | Scores et dosages | Poids, âge, constantes | Score calculé par un outil déterministe, expliqué par le modèle | Le calcul n'est jamais fait par le modèle lui-même |
| IA-05 | Pré-lecture d'images | Photo de peau, radiographie, fond d'œil | Observations et hypothèses classées | Mention « second avis », décision au médecin |
| IA-06 | Dictée et compte rendu | Audio du médecin | Compte rendu structuré | Relu et signé par le médecin |
| IA-07 | Traduction patient–médecin | Messages écrits | Texte traduit | Texte original conservé et affiché |
| IA-08 | Analyse d'emballage de médicament | Photo de la boîte | Anomalies détectées | Alerte seulement, jamais un verdict (section suivante) |

**Déploiement**

- Serveur d'inférence vLLM sur GPU cloud, pour la version 26B. Cible : réponse en moins de 8 secondes pour IA-02 et IA-03.
- Version E4B via Ollama ou llama.cpp sur un poste local dans les centres de santé partenaires mal connectés.
- Recherche dans les recommandations (RAG) : base vectorielle pgvector, alimentant le modèle avec les guides de l'OMS et des ministères, versionnés.
- Aucune donnée patient n'est utilisée pour réentraîner le modèle sans un protocole validé par le comité d'éthique.

**Évaluation obligatoire avant le pilote** : 300 cas cliniques africains anonymisés, notés par 3 médecins. Le module n'est activé que si le taux d'erreur grave est jugé acceptable par le comité médical. Chaque version du modèle et des prompts est tracée et réévaluée avant mise en production. Les conditions d'utilisation de MedGemma fixées par Google sont à faire valider par le juriste.

## Module de détection des faux médicaments

Le module ne délivre jamais le verdict « faux ». Il affiche l'un de trois résultats : « authentifié par le fabricant », « non vérifiable » ou « suspect, signalement transmis ». Seule l'autorité nationale du médicament confirme un produit falsifié. Le module n'est activé que dans un pays dont l'autorité a signé un protocole d'accord.

| ID | Exigence | Priorité |
| --- | --- | --- |
| MDC-01 | Saisie manuelle ou scan (caméra) du code à gratter, du code-barres GS1 DataMatrix et du numéro de lot | M |
| MDC-02 | Interrogation de l'API du service d'authentification partenaire (mPedigree, Sproxil ou PharmaSecure, selon le pays) | M |
| MDC-03 | Vérification du numéro d'autorisation de mise sur le marché dans le registre national, importé et mis à jour chaque semaine | M |
| MDC-04 | Comparaison du lot et de la date avec la liste des alertes publiées par l'OMS et l'autorité nationale | M |
| MDC-05 | Photo de l'emballage analysée par l'IA (IA-08) : fautes, logo, typographie, lot ou date incohérents | S |
| MDC-06 | Formulaire de signalement : photos, lieu d'achat (pharmacie, marché, ambulant), ville, date | M |
| MDC-07 | Envoi du signalement à l'autorité nationale (API, e-mail sécurisé ou export), au format compatible avec le système GSMS de l'OMS | M |
| MDC-08 | Carte des signalements par zone, visible par les vérificateurs et les autorités | S |
| MDC-09 | Disponible par SMS : le code est envoyé à un numéro court, la réponse revient par SMS | S |
| MDC-10 | Message systématique en cas de doute : ne pas prendre le médicament, consulter un pharmacien ou un médecin de la plateforme | M |

Le signalement doit pouvoir être anonyme. Le lieu d'achat est enregistré au niveau de la ville, pour protéger les personnes qui signalent.

## Architecture technique

L'architecture est un monolithe modulaire, et non des microservices : c'est plus simple à maintenir pour une petite équipe, tout en gardant des modules séparés qu'on pourra détacher plus tard. Seuls la visio et l'IA tournent à part, car ils demandent des serveurs spécifiques.

&#91;embedded content: Architecture Med'in Africa · 5 couches\]

Aucune interface n'accède directement aux bases ou à l'IA : la passerelle contrôle chaque requête. Les services externes passent par des adaptateurs, pour changer de fournisseur selon le pays.

| Couche | Technologie retenue |
| --- | --- |
| Front (site, PWA patient et médecin, back-office) | Next.js (React, TypeScript), Tailwind CSS, service worker pour le hors ligne, i18n |
| API et services | NestJS (Node.js, TypeScript), API REST + façade FHIR (HAPI FHIR ou Medplum auto-hébergé) |
| Files d'attente | Redis + BullMQ (SMS, rappels, signalements, tâches IA) |
| Bases | PostgreSQL 16, pgvector pour la recherche dans les guides |
| Fichiers | Stockage objet compatible S3, chiffré |
| Visio | Jitsi Meet auto-hébergé, serveur coturn |
| IA | vLLM sur GPU (MedGemma 2 26B) ; Ollama ou llama.cpp en local (E4B) |
| Infrastructure | Conteneurs Docker, Kubernetes léger (k3s) ou Docker Compose au pilote, Terraform, CI/CD GitHub Actions |
| Supervision | Prometheus, Grafana, Loki, Sentry auto-hébergé |

Environnements : développement, test, pré-production (données fictives uniquement) et production. Hébergement chez un fournisseur cloud qui offre des crédits aux ONG, avec une région conforme aux règles de chaque pays pour la base santé.

## Modèle de données principal

Les données sont réparties en deux bases séparées : une base « plateforme » (comptes, agenda, contenus) et une base « santé » (dossiers cliniques). La base santé est hébergée dans la région exigée par chaque pays et chiffrée champ par champ pour les données sensibles. Les objets cliniques suivent les ressources FHIR R4 pour l'interopérabilité.

| Entité | Base | Ressource FHIR | Champs clés |
| --- | --- | --- | --- |
| Utilisateur | Plateforme | — | id, téléphone, e-mail, langue, pays, rôles, 2FA, statut |
| Patient | Santé | Patient | identité, date de naissance, sexe, aidants liés, consentements |
| Médecin | Plateforme | Practitioner | spécialités, langues, pays d'exercice, numéro d'Ordre, statut de vérification |
| Justificatif | Plateforme (stockage chiffré) | — | type, fichier, date d'expiration, décision du vérificateur |
| Créneau, rendez-vous | Plateforme | Slot, Appointment | début, fin, fuseau, statut, canal (vidéo, audio, message) |
| Triage | Santé | QuestionnaireResponse | réponses, niveau d'urgence, version des règles et du modèle |
| Consultation | Santé | Encounter | motif, notes, diagnostic, durée, médecin, patient |
| Observation, document | Santé | Observation, DocumentReference | constantes, résultats, images, comptes rendus |
| Ordonnance | Santé | MedicationRequest | médicaments, posologie, signature, QR code de vérification |
| Suggestion IA | Santé | — | cas d'usage, entrée (hachée), sortie, sources, décision du médecin, version du modèle |
| Consentement | Santé | Consent | type, portée, date, révocation |
| Signalement médicament | Plateforme | — | code, lot, photos, ville, résultat, statut de transmission à l'autorité |
| Journal d'audit | Base dédiée, en ajout seul | AuditEvent | acteur, action, ressource, motif, horodatage, adresse IP |

Durées de conservation : à fixer avec le juriste selon chaque pays. Par défaut, un dossier médical inactif est archivé après 10 ans, et les journaux d'audit sont conservés 6 ans.

## Sécurité, données de santé et conformité

La plateforme traite des données de santé : le niveau d'exigence de sécurité est celui d'un hébergeur de données de santé. Un audit de sécurité externe (test d'intrusion) est une condition de mise en production du pilote.

**Exigences de sécurité**

| ID | Exigence |
| --- | --- |
| SEC-01 | TLS 1.3 partout, HSTS, en-têtes de sécurité (CSP stricte, X-Frame-Options) |
| SEC-02 | Chiffrement au repos AES-256 ; chiffrement champ par champ des données cliniques ; clés dans un gestionnaire de clés (KMS), rotation annuelle |
| SEC-03 | Authentification : OTP par SMS pour les patients, 2FA obligatoire pour les médecins et les administrateurs, sessions de 30 minutes côté médecin |
| SEC-04 | Contrôle d'accès côté serveur sur chaque requête, par rôle, pays et lien de soin |
| SEC-05 | Téléconsultation chiffrée (DTLS-SRTP), aucun enregistrement audio ou vidéo par défaut |
| SEC-06 | Journal d'audit en ajout seul, horodaté, exporté quotidiennement hors du système principal |
| SEC-07 | Sauvegardes chiffrées quotidiennes, copie dans une seconde région, test de restauration chaque trimestre |
| SEC-08 | Analyse automatique des dépendances et du code (SAST) à chaque déploiement ; correctifs critiques sous 72 heures |
| SEC-09 | Protection contre les abus : limitation de débit, détection des comptes médecins frauduleux, CAPTCHA léger |
| SEC-10 | IA : filtrage des injections de prompt, aucune donnée envoyée à un service d'IA externe sans accord du comité |
| SEC-11 | Procédure de gestion des violations de données : notification à l'autorité sous 72 heures (RGPD) |

**Conformité réglementaire**

- RGPD, car l'association est française ; analyse d'impact (AIPD) obligatoire avant le lancement, délégué à la protection des données (DPO) désigné.
- Loi de protection des données de chaque pays pilote, y compris les éventuelles obligations d'hébergement local.
- Autorisation de télémédecine délivrée par le ministère de la Santé de chaque pays.
- Statut réglementaire de l'IA : à qualifier avec un juriste santé. Un logiciel d'aide au diagnostic peut être considéré comme un dispositif médical. Le choix « aide au médecin, jamais au patient seul » réduit ce risque.
- Si l'hébergement des données de patients français devient nécessaire : hébergeur certifié HDS.

## Exigences non fonctionnelles

La plateforme est conçue pour un téléphone Android d'entrée de gamme (2 Go de mémoire) sur un réseau 3G instable. C'est l'appareil de référence pour tous les tests.

| ID | Exigence | Cible mesurable |
| --- | --- | --- |
| NF-01 | Poids de la PWA au premier chargement | Moins de 300 Ko compressés ; moins de 150 Ko pour le site public |
| NF-02 | Affichage de la page d'accueil en 3G lente | Moins de 4 secondes (Largest Contentful Paint) |
| NF-03 | Mode hors ligne | Dossier, ordonnances et rendez-vous consultables hors ligne ; envois mis en file d'attente |
| NF-04 | Téléconsultation en faible débit | Audio utilisable à 64 kbit/s ; bascule vidéo → audio → messages sans perte de la session |
| NF-05 | Disponibilité | 99,5 % par mois pendant le pilote |
| NF-06 | Temps de réponse de l'API | 95 % des requêtes en moins de 500 ms (hors IA) |
| NF-07 | Montée en charge | 200 consultations simultanées au pilote ; architecture extensible à 6 pays sans réécriture |
| NF-08 | Langues | Français, anglais et arabe (affichage de droite à gauche) au pilote ; swahili, haoussa et wolof ensuite ; traductions dans des fichiers externes |
| NF-09 | Accessibilité | WCAG 2.2 niveau AA ; pictogrammes et audio pour les patients peu alphabétisés |
| NF-10 | Navigateurs | Chrome Android 90 et plus, Safari iOS 15 et plus, navigateurs de bureau récents, Opera Mini en lecture seule |
| NF-11 | Observabilité | Journaux centralisés, métriques, alertes, aucune donnée de santé dans les journaux techniques |
| NF-12 | Maintenabilité | Couverture de tests de 70 % minimum sur le back-end, documentation de l'API en OpenAPI |

## Intégrations et API externes

Chaque service externe passe par un adaptateur interne, pour pouvoir changer de fournisseur selon le pays ou les conventions obtenues sans modifier le cœur de la plateforme.

| Service | Usage | Option privilégiée | Alternative |
| --- | --- | --- | --- |
| SMS et OTP | Codes de connexion, rappels | Opérateur local partenaire ou agrégateur africain | Twilio |
| WhatsApp | Rendez-vous, rappels, suivi | WhatsApp Business Platform (API Cloud de Meta) | Prestataire agréé par Meta |
| Vidéo et audio | Téléconsultation | Jitsi auto-hébergé + serveur TURN | LiveKit auto-hébergé |
| IA | MedGemma 2 | vLLM sur GPU (crédits cloud ONG) | Google Cloud Model Garden |
| Cartographie | Centres de santé, pharmacies | OpenStreetMap + tuiles hors ligne | Crédits Google Maps Platform pour ONG |
| Authentification de médicaments | Codes à gratter | API mPedigree ou Sproxil selon le pays | Registre national seul |
| Registres officiels | Ordres des médecins, autorisations de mise sur le marché | API si disponible, sinon import CSV hebdomadaire | Vérification manuelle |
| Dons | Dons et reçus fiscaux | Plateforme de dons associative française | Stripe |
| E-mail transactionnel | Notifications, reçus | Brevo | Amazon SES |
| Systèmes nationaux | Remontée de statistiques sanitaires | Export vers DHIS2 (agrégé, anonymisé) | Export CSV |

**API Med'in Africa** : API REST versionnée (/v1), documentée en OpenAPI, avec une façade FHIR R4 en lecture pour les partenaires autorisés (ministères, hôpitaux). L'accès partenaire se fait par OAuth 2.0 avec des périmètres limités et une convention signée.

## Lots de livraison, recette et critères d'acceptation

Le développement se fait en 5 lots, en sprints de 2 semaines, avec une démonstration au comité médical à la fin de chaque lot. Ces lots suivent le calendrier du plan de projet (pilote en septembre 2027).

| Lot | Contenu | Livrables | Fin prévue |
| --- | --- | --- | --- |
| L0 – Socle | Dépôt Git, intégration et déploiement continus, environnements, authentification, rôles, journal d'audit | Environnements de test et de pré-production en ligne | Fin avril 2027 |
| L1 – Site public et inscriptions | Site public, inscription et vérification des médecins, back-office de vérification | Site en ligne, premiers médecins en cours de vérification | Fin mai 2027 |
| L2 – Parcours de soin | Recherche, rendez-vous, téléconsultation, dossier, ordonnances, rappels SMS et WhatsApp | Parcours patient–médecin complet | Fin juillet 2027 |
| L3 – IA et médicaments | Cas d'usage IA-01 à IA-08, module de détection des faux médicaments, évaluation sur 300 cas | Rapport d'évaluation de l'IA | Mi-août 2027 |
| L4 – Durcissement | Test d'intrusion, corrections, tests de charge, tests terrain en 3G, traductions finales | Rapport d'audit, procès-verbal de recette | Fin août 2027 |

**Recette**

- Chaque exigence M (indispensable) a au moins un scénario de test, écrit avant le développement.
- Tests de bout en bout automatisés sur les parcours critiques : inscription, rendez-vous, consultation, ordonnance, signalement.
- Tests terrain dans chaque pays pilote par 10 médecins et 30 patients volontaires, sur des téléphones d'entrée de gamme.
- Anomalies classées en bloquante, majeure ou mineure ; aucune anomalie bloquante ou majeure ouverte au lancement.

**Critères d'acceptation pour le lancement du pilote**

- [ ] 100 % des exigences M livrées et recettées
- [ ] Test d'intrusion externe sans faille critique ou haute non corrigée
- [ ] Analyse d'impact (AIPD) validée par le DPO
- [ ] Évaluation de l'IA validée par le comité médical
- [ ] Consultation audio réussie à 64 kbit/s sur l'appareil de référence
- [ ] Autorisation de télémédecine obtenue dans chaque pays pilote
- [ ] Protocole d'accord signé avec l'autorité du médicament (pour activer le module médicaments)
- [ ] Documentation remise : API (OpenAPI), exploitation, sauvegarde et restauration, guide administrateur

**Propriété et réversibilité** : le code, les données et les comptes d'hébergement appartiennent à l'association Med'in Africa, pas à WebPlus. Le code est publié en open source, ce qui permet à un autre prestataire de reprendre le projet.
