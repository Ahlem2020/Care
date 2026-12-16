# Plan de mise à jour — Med'in Africa

Ce plan transforme progressivement le socle CareLink existant vers le cahier des
charges Med'in Africa. Il ne remplace pas le cahier des charges technique.

## État de départ

- [x] PostgreSQL local accessible à l'API sur `127.0.0.1:5432`.
- [x] Vérification de l'état API et de la connexion à la base : succès.
- [x] Connexion médecin et administrateur de démonstration vérifiée.
- [x] Parcours médecin ouvert dans le navigateur et dossiers de démonstration chargés.
- [x] Trois bases Med'in Africa distinctes sont créées et migrées ; le modèle
  et les données CareLink restent en place.

L'échec « Erreur interne » à la connexion venait d'un désaccord entre le mot de
passe du rôle PostgreSQL local et la configuration de développement. Le rôle a
été réaligné sur le DSN local. Le Compose PostgreSQL expose maintenant son port
uniquement sur la boucle locale, sans toucher aux autres conteneurs.

## Décisions de conception

- Conserver le monolithe modulaire décrit par le cahier des charges.
- Séparer les données dans trois bases logiques : **plateforme**, **santé** et
  **audit**. En développement, elles pourront partager un serveur PostgreSQL ;
  en production, la base santé devra respecter la région d'hébergement du pays.
- Ne pas ajouter de clés étrangères inter-bases : les liens entre bases seront
  vérifiés par les services applicatifs et couverts par des tests.
- Aligner les objets cliniques sur FHIR R4 lorsque cela s'applique.
- Réserver les données de démonstration aux environnements locaux/de test ; ne
  jamais copier de données patient réelles dans les fixtures.
- Utiliser `maquette/` comme référence UX : navigation mobile prioritaire,
  surfaces aérées, vert profond et crème, accent ambre, états lisibles et
  interactions accessibles. Les écrans médecin, téléconsultation, pré-triage,
  annuaire, vérification de médicaments et back-office servent de guides, pas
  de spécification de données.

## Lots de réalisation

### Lot 0 — Socle et accès aux données

- [x] Ajouter des configurations, moteurs et sessions SQLAlchemy distincts pour
  plateforme, santé et audit.
- [x] Installer Alembic et créer une chaîne de migrations indépendante pour
  chaque base ; les changements de schéma ne doivent pas dépendre de
  `create_all()` au démarrage.
- [x] Définir les identités de compte, rôles multiples, pays, rôles à portée
  géographique et états de vérification des médecins.
- [x] Créer le journal d'audit append-only : acteur, action, ressource, motif,
  horodatage et adresse IP ; interdire les mises à jour/suppressions par le rôle
  applicatif via un trigger PostgreSQL. Les rôles d'exécution least-privilege
  restent à configurer pour la production.
- [x] Prévoir les consentements séparés et révocables, avec portée et version
  de politique.
- [ ] Ajouter les interfaces de chiffrement des champs sensibles et de gestion
  des clés.
- [x] Tester les contraintes de rôle, l'absence de clés étrangères inter-bases
  et l'immuabilité du journal d'audit.
- [ ] Écrire des tests d'autorisation par pays et d'accès aux données de santé ;
  ne pas journaliser de contenu médical.

### Lot 1 — Site public et inscription des médecins

- [x] Modéliser les profils de médecins, pays d'exercice, statut et historique
  des décisions de vérification.
- [ ] Ajouter les référentiels de spécialités et langues, et les pièces
  justificatives chiffrées.
- [x] Ajouter le référentiel pays.
- [ ] Ajouter les référentiels de spécialités et de langues.
- [ ] Implémenter l'annuaire public avec filtres et seuls les médecins vérifiés.
- [ ] Construire la file de vérification du back-office en s'inspirant de la
  maquette administrateur.

### Lot 2 — Parcours de soins

- [ ] Séparer les patients, aidants, consentements et ressources cliniques de la
  base plateforme.
- [ ] Ajouter les disponibilités, créneaux, rendez-vous, triages et consultations.
- [ ] Ajouter observations, références de documents, ordonnances et signatures
  vérifiables.
- [ ] Construire les parcours PWA patient et médecin, avec adaptation
  mobile/faible débit inspirée des maquettes.
- [ ] Garantir les contrôles d'accès par pays, rôle et lien de soin pour toute
  lecture clinique.

### Lot 3 — IA et médicaments

- [ ] Persister les suggestions IA avec cas d'usage, versions du modèle et des
  règles, sources, décision du médecin et empreinte de l'entrée.
- [ ] Garder les règles d'urgence déterministes prioritaires ; toute sortie IA
  reste un brouillon soumis au médecin.
- [ ] Modéliser les médicaments et leurs références nationales, les lots,
  vérifications et signalements anonymisables.
- [ ] N'afficher que les états autorisés (« authentifié par le fabricant »,
  « non vérifiable », « suspect, signalement transmis ») et le conseil de
  prudence prévu au cahier des charges.
- [ ] Isoler les intégrations IA et fabricants derrière des adaptateurs
  remplaçables.

### Lot 4 — Durcissement et recette

- [ ] Ajouter export/suppression des données patient, politique de conservation,
  sauvegarde/restauration et procédures de violation.
- [ ] Valider chiffrement, MFA, audit append-only, sécurité des fichiers,
  limitation de débit et séparation des régions.
- [ ] Automatiser les scénarios obligatoires, les tests de charge et les tests
  d'accès non autorisé ; mesurer la couverture backend.
- [ ] Vérifier les parcours sur Android d'entrée de gamme, réseau 3G, mode hors
  ligne, accessibilité et langues/RTL.
- [ ] Compléter la documentation OpenAPI, exploitation et migrations.

## Prochaine tranche proposée

Terminer le lot 0 en ajoutant la gestion des clés et les contrôles d'accès par
pays/rôle, puis configurer des rôles PostgreSQL least-privilege. Garder la base
CareLink et ses fixtures intactes ; ne pas déplacer ni exposer de données
cliniques avant validation d'une stratégie explicite de migration.
