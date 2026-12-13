# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

React 18 + Vite 5 + React Router 6 (existing), Tailwind CSS (to be added), TypeScript (to be added). Deployment: Docker Compose (dev), Kubernetes (prod).

## Users

**Primary: Patients** in francophone African countries (pilot: 2 countries), seeking free teleconsultation. Low-end Android phones (2 GB RAM), unstable 3G (64 kbit/s). Low literacy; need pictograms, audio, RTL support.

**Secondary: Doctors** (volunteers) verified by national medical councils. Need agenda, consultation room, AI assistant, e-prescription.

**Tertiary: Country Verifiers** (ministry/ordre delegates) who validate doctors and process drug alerts.

**Quaternary: Admins** (platform operators) managing content, settings, anonymized impact stats.

## Product Purpose

Free teleconsultation platform connecting patients with verified volunteer doctors across francophone Africa. AI (MedGemma 2) assists but never replaces the doctor. Drug verification module protects against counterfeit medicines. Measurable pilot goals: 150 verified doctors, 5,000 consultations, median wait < 48h, audio-only works on 3G.

## Positioning

Only free, doctor-in-the-loop, mobile-first, offline-capable telehealth platform built for African connectivity constraints, with integrated AI triage/assistant and drug verification — all open source (AGPL-3.0).

## Operating Context

- **Environments**: dev, test, staging (synthetic data only), production
- **Pilot countries**: 2 francophone African countries (TBD), each with local data residency for health DB
- **Compliance**: RGPD (French association), national data protection laws, telemedicine authorization per country, potential HDS if French patient data
- **Infrastructure**: Docker Compose locally; k3s/K8s in prod; Terraform; GitHub Actions CI/CD
- **Observability**: Prometheus, Grafana, Loki, Sentry (self-hosted)
- **External adapters**: SMS/WhatsApp (local aggregator/Twilio), Jitsi Meet (video), vLLM/Ollama (AI), mPedigree/Sproxil (drug auth), OpenStreetMap (offline maps), Brevo (email), DHIS2 (health stats)

## Capabilities and Constraints

**Core capabilities (v1 pilot):**
- Public site (SSG): homepage, doctor directory, drug verification, doctor registration, blog, donations, impact dashboard
- Patient PWA: phone+OTP signup, dual consent (data + AI), doctor search, AI pre-triage, appointment booking, video/audio/chat consultation, medical record, signed PDF prescriptions with QR, offline access
- Doctor PWA: profile, recurring volunteer slots, virtual waiting room with triage summary, consultation room (video/audio/chat), structured notes, AI assistant (MedGemma 2), e-prescription with interaction alerts, tele-expertise, volunteer attestation
- Back-office: doctor verification queue per country (video interview), reference data management (countries, specialties, languages, drugs, health centers), drug alert queue with national authority export, content moderation, anonymized impact dashboard, audit log viewer, AI quality tracking
- AI MedGemma 2: 8 use cases (pre-triage, clinical summary, decision support, scores/dosages, image pre-read, dictation, translation, drug package analysis) — all doctor-in-the-loop, deterministic emergency rules override model
- Drug verification: 3 results only (authenticated / not verifiable / suspect+alert), never "fake"; anonymous reporting; city-level location only

**Hard constraints:**
- Gratuité totale — no billing, no payment integration
- Doctor in the loop for ALL AI output — never autonomous
- Mobile-first, offline-capable, <300 KB PWA first load, <150 KB public site
- Audio-only consultation at 64 kbit/s
- Health data encrypted at rest (AES-256), field-level encryption, keys in KMS, annual rotation
- Audit log append-only, daily export off-system
- No patient health data in technical logs
- 7 roles with geographic RBAC (visitor, patient, caregiver, doctor_pending, doctor_verified, country_verifier, admin)
- Strong auth: SMS OTP for patients, mandatory 2FA (TOTP/SMS) for doctors/verifiers/admins
- Emergency "break-glass" access for doctors (mandatory reason, logged, reviewed)
- WCAG 2.2 AA, RTL (Arabic), pictograms/audio for low literacy
- Open source AGPL-3.0, no irreplaceable paid dependencies

**Out of v1 scope:** native iOS/Android apps, USSD, billing, payroll, autonomous AI diagnosis, forum, shop.

## Brand Commitments

**Name:** Med'in Africa (medinafrica.org)
**Voice:** Warm, trustworthy, accessible, medical but not clinical, empowering
**Visual identity (from maquette & spec):** Deep green primary, cream/off-white surfaces, amber accent, generous whitespace, mobile-first, accessible states. No stock medical clichés.
**Languages:** French, English, Arabic (RTL) at pilot; Swahili, Hausa, Wolof later
**Assets:** Maquette screenshots in `maquette/` (9 WhatsApp images showing: public homepage, doctor directory, doctor profile, patient triage, consultation room, prescription, drug verification, admin verification queue, admin dashboard)

## Evidence on Hand

- Technical specification: `Med'in Africa — Cahier des charges technique.md`
- Maquette screenshots: `maquette/WhatsApp Image 2026-12-08 at 17.10.19*.jpeg` (9 images)
- Existing CareLink backend (FastAPI/SQLAlchemy/PostgreSQL) with separate platform/health/audit databases — Lot 0 complete
- Existing CareLink frontend (React/Vite) — to be redesigned per Med'in Africa spec

## Product Principles

1. **Gratuité radicale** — Every feature free; sustainability via grants/donations, never patients/doctors
2. **Médecin dans la boucle** — AI assists, doctor decides; deterministic safety rules always override model
3. **Mobile & faible connexion d'abord** — Design for 2 GB Android on 3G; offline-first; audio fallback
4. **Données de santé souveraines** — Local hosting per country; field-level encryption; audit trail; no surveillance
5. **Accessibilité par défaut** — WCAG 2.2 AA, RTL, pictograms, audio, low-literacy friendly

## Accessibility & Inclusion

- WCAG 2.2 Level AA minimum
- RTL support for Arabic (and future Hebrew)
- Pictograms + audio for low-literacy patients
- High contrast, scalable text, focus-visible, reduced motion
- Offline-capable PWA with service worker
- Test on entry-level Android (2 GB RAM), Chrome 90+, Safari iOS 15+, Opera Mini (read-only)