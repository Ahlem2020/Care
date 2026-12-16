# Plan de production — Med'in Africa

Audit de préparation à la production (backend, frontend, ops) — synthèse des
constats réels relevés dans le code. Chaque tâche cite la cause et le fichier
concerné. Ordonnées par priorité : **P0** bloque la mise en production,
**P1** requis rapidement, **P2** qualité, **P3** confort.

---

## P0 — Bloquant

1. **Chiffrement des données de santé au repos.** Aucune bibliothèque de
   chiffrement (`cryptography`/`nacl`) ni code de chiffrement ; les champs PHI
   sont en clair (`models.py`). Les colonnes `encrypted_demographic_payload` /
   `encryption_key_version` existent mais rien ne les remplit.
   → Chiffrement champ-par-champ AES-256, clés en KMS, rotation annuelle.
2. **Autorisation objet (IDOR) sur les examens.** `create_exam`, `suggest_doctor`,
   `assign_exam`, `exams_for_patient` (`routers/exams.py`) ne vérifient jamais
   que `patient.doctor_id == user.id` : tout médecin peut lire/créer les examens
   d'un patient d'un autre médecin. Même risque sur `messages.py` et
   `files.py:50` (documents d'assurance servis à tout médecin, pas admin seul).
   → Vérifier la propriété patient sur chaque lecture/écriture clinique.
3. **Journal d'audit incomplet.** `security.audit` n'est appelé qu'en auth et
   pour `medgemma.draft` ; les mutations cliniques (patient, dossier, historique,
   ordonnances, examens, messages, documents, abonnements) ne sont pas
   journalisées. → Auditer chaque mutation (acteur, action, ressource, IP).
4. **Couche conformité morte.** Consentements, 2FA, isolement pays, événements
   d'audit immuables sont définis (`app/medinafrica/*`) mais **aucun routeur ne
   les importe** : l'app tourne sur l'ancien schéma mono-base.
   → Câbler consentement (données + IA), droit à l'effacement, export et rétention.
5. **Migrations des 3 bases Med'in Africa absentes du conteneur.**
   `backend/Dockerfile` ne copie et n'exécute que la piste legacy
   `alembic upgrade head` ; `migrations_platform/health/audit` ne sont jamais
   appliquées → les bases restent vides. → Migrer les 4 bases au démarrage.
6. **TLS + HSTS + CSP.** `nginx.conf` n'écoute que sur 80, pas de HTTPS ni HSTS ;
   CSP absent de `nginx.conf` et de `SecurityHeadersMiddleware`.
7. **Paiement factice.** `initiate-payment` (`subscriptions.py`) passe le statut à
   `paid` sans appel fournisseur, webhook ni signature ; body non validé.
   → Intégrer Konnect (webhook + idempotence) ou désactiver la facturation.
8. **MFA.** Aucune 2FA pour médecins/admins (seule colonne `two_factor_enabled`
   inutilisée). → TOTP/SMS requis pour les professionnels.
9. **Jetons en localStorage + token WebSocket dans l'URL.** `api.js` stocke
   access+refresh en `localStorage` (exfiltrable par XSS) et passe le token dans
   la query de `/messages/ws`. → Cookies httpOnly, WS authentifié par cookie.

## P1 — Requis rapidement

10. **Sauvegarde/restauration** des 4 bases (pg_dump/WAL, rétention INPDP/RGPD).
11. **Chemin de déploiement** : manifestes k8s/Helm/Terraform + CI qui publie
    les images (`push: false` aujourd'hui) et déploie.
12. **Observabilité** : endpoint `/metrics` (Prometheus), alertes, traces.
13. **Rôles PostgreSQL least-privilege** (dont rôle audit non modifiable).
14. **Limitation de débit partagée** : passer de l'en-mémoire (`slowapi`) à Redis
    (sinon ×N workers), et lire `X-Forwarded-For` derrière le proxy.
15. **Analyse antivirus / désarmement des uploads** (ClamAV, désarmement PDF).
16. **Consentement IA vérifié** avant envoi des notes à Ollama.
17. **Réinitialisation de mot de passe + vérification email.**
18. **Révocation du token d'accès** à la déconnexion + détection de réutilisation
    du refresh.

## P2 — Qualité

19. **Performance front** : lazy-load GSAP/Lenis (sortir du chemin critique),
    images responsives/compressées (le landing dépasse 150 Ko).
20. **Tests front** (Vitest) + TypeScript réel (ou retirer `tsconfig`/`tsc -b`).
21. **Accessibilité** : focus trap + `aria-modal` + Escape + retour de focus sur
    les modales (`Admin.jsx`, `PatientDetail.jsx`, `MedicalDocs.jsx`), `alt` sur
    les images de contenu (`Blog.jsx`), focus clavier du tablist (`DrugVerification`).
22. **XSS** : remplacer `document.write` de `PrintModal` et `dangerouslySetInnerHTML`
    de `Legal.jsx` par du rendu sûr.
23. **États d'erreur/chargement** : les pages admin avalent les échecs
    (`.catch(() => {})`), pas de retry ; ne pas afficher `detail` brut au client.
24. **Script `lint` cassé** : `eslint` absent des dépendances ; cibler les `.jsx`.
25. **Page 404 réelle** au lieu du redirect silencieux `* → /`.
26. **Healthcheck DB-aware** dans Docker (utiliser `/api/ready` + ping des 4 bases).

## P3 — Confort

27. Épingler les images de base par digest ; `npm ci` sans fallback `npm install`.
28. Scan de secrets (gitleaks/trufflehog) en CI + tests avec service Postgres.
29. Validation stricte des placeholders de secrets (`config.py`).
30. Retirer `bricolage-latin-800.woff2` inutilisé ; réduire les familles Google Fonts.
31. Sortir `.claude/settings.local.json` du suivi git.
32. Supprimer les identifiants de démo faibles du seed (`admin123`…).

---

## Déjà correct

Secrets non commités (`.env` ignoré), gating production solide (CORS wildcard
refusé, `SEED_DEMO` interdit, docs désactivées), gunicorn non-root + healthcheck,
build multi-stage front + fallback SPA + gzip, `depends_on: service_healthy`,
36 tests backend qui passent, migrations legacy + 3 pistes définies, HSTS déjà
dans le middleware (mais pas dans nginx), `prefers-reduced-motion` géré sur le landing.
