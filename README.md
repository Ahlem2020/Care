# CareLink Santé — Plateforme de coordination des soins

Full-stack **MVP scaffold** for the medical care-coordination platform described in the
cahier des charges. **Python (FastAPI)** backend + **React (Vite)** frontend, wired end to end.

> This is a working foundation to build on — not a finished production medical product.
> See **"MVP vs. production"** at the bottom.

---

## Stack

| Layer        | Tech                                                  |
|--------------|-------------------------------------------------------|
| Backend      | FastAPI · SQLAlchemy 2 · Pydantic v2 · JWT (PyJWT)    |
| Database     | PostgreSQL 16 · SQLAlchemy 2                          |
| Frontend     | React 18 · Vite 5 · React Router 6 (no UI framework)  |
| Real-time    | FastAPI WebSocket (`/api/messages/ws`)                |
| AI affectation | Rule-based stub (integration point for vLLM/llama.cpp) |
| OCR          | Stub (integration point for Tesseract / a vision model) |

---

## Run it (two terminals)

### 0. PostgreSQL

The backend requires PostgreSQL. From the repository root, create the Compose and
backend environment files, replace the example signing keys with random local
values, then start the database:

```bash
cp backend/.env.example .env
cp backend/.env.example backend/.env
docker compose up -d db
```

Keep `POSTGRES_PASSWORD` in the root `.env` aligned with `DATABASE_URL` in
`backend/.env`. The database port is bound to `127.0.0.1` for local development.
On a new volume, Compose also creates the empty Med'in Africa platform, health,
and audit databases. Existing volumes do not rerun database initialization;
see [backend/README_MIGRATIONS.md](backend/README_MIGRATIONS.md) before applying
the separate migrations.

### 1. Backend → http://localhost:8000

```bash
cd backend
python3 -m venv .venv && source .venv/bin/activate      # Windows: .venv\Scripts\activate
pip install -r requirements.txt
# Set SEED_DEMO=true in .env for a fresh local database only.
uvicorn app.main:app --reload --port 8000
```

With `SEED_DEMO=true`, startup creates the schema and inserts synthetic demo data,
including the demo patient account. Keep it disabled outside local development.
Interactive API docs: **http://localhost:8000/docs**

### 2. Frontend → http://localhost:5173

```bash
cd frontend
npm install
npm run dev
```

Vite proxies `/api` → `http://localhost:8000` (incl. WebSocket), so no CORS setup needed in dev.

### Demo logins

| Rôle    | Email                | Mot de passe |
|---------|----------------------|--------------|
| Admin   | admin@carelink.tn    | `admin123`   |
| Médecin | salma@carelink.tn    | `doctor123`  |
| Patient | patient@carelink.tn | `patient123` |

Other doctors (all `doctor123`): `anis@carelink.tn` (neuro), `mehdi@carelink.tn` (généraliste).

---

## What's implemented

**Admin space** — anonymised impact stats, account management and the doctor verification queue (entretien / validation / refus motivé). Administrators cannot open nominative clinical records.
**Médecin space** — patients CRUD, dossier patient (clinical data with sparklines, documents + OCR fields, history with **draft system** + finalize, ordonnances from templates).
**Examens & affectation IA** — exam catalog, doctor suggestion scored by specialty + load, assign → notifies via patient history.
**Messagerie temps réel** — doctor-to-doctor chat over WebSocket (REST fallback).
**Ordonnances** — per-doctor reusable templates.
**Vérification des médicaments** — registre national algérien (5 380 présentations, MIPH, édition juin 2026) importé dans PostgreSQL, recherche par nom/AMM, lecture DataMatrix (GTIN, lot, péremption), comparaison aux alertes OMS/autorité et signalement anonyme à l'échelle de la ville. Sans partenaire fabricant signé (mPedigree / Sproxil / PharmaSecure), le résultat est « non vérifiable » : la plateforme n'invente jamais un feu vert.

Voir [`backend/deploy/README.md`](backend/deploy/README.md) pour le rafraîchissement hebdomadaire, l'import des alertes et la file d'envoi des signalements. `backend/app/data/README.md` documente la source, la licence MIT et les limites réglementaires du jeu de données.

### Key integration points
- `backend/app/routers/exams.py → suggest_doctor()` — replace the rule-based scorer with a call to your **vLLM / llama.cpp** service.
- `backend/app/routers/patients.py → _fake_ocr()` — replace with **Tesseract / a vision model** to extract doctor name + exam date.
- `backend/app/drugs/auth.py` — connect the signed mPedigree / Sproxil / PharmaSecure endpoint (`DRUG_AUTH_PROVIDER`, `DRUG_AUTH_BASE_URL`, `DRUG_AUTH_API_KEY`, `DRUG_AUTH_COUNTRIES`). Until then the API returns `not_configured` and the UI shows « non vérifiable ».
- `backend/app/drugs/authority.py` — set `DRUG_REPORT_WEBHOOK_URL` so suspect reports reach the authority. Without it, reports stay in the local outbox and the UI never claims they were transmitted.

### Database configuration

Set `DATABASE_URL` in `backend/.env` to the PostgreSQL instance:
```
DATABASE_URL=postgresql+psycopg://user:pass@localhost:5432/carelink
```

---

## Project layout

```
carelink/
├── backend/
│   ├── requirements.txt
│   ├── .env.example
│   └── app/
│       ├── main.py            # app + CORS + routers + startup seed
│       ├── config.py          # settings (env-driven)
│       ├── database.py        # SQLAlchemy engine/session
│       ├── models.py          # all ORM models
│       ├── schemas.py         # Pydantic v2 schemas
│       ├── security.py        # password hashing + JWT + auth deps
│       ├── seed.py            # idempotent demo data
│       └── routers/           # auth, patients, exams, doctors, admin, messages
└── frontend/
    ├── package.json, vite.config.js, index.html
    └── src/
        ├── main.jsx, App.jsx  # entry + router (role-based protected routes)
        ├── api.js, auth.jsx   # API client + auth context
        ├── styles.css         # design system (petrol/teal medical theme)
        ├── components/        # Layout, ui (icons/chips/avatar)
        └── pages/             # Login, Admin, Patients, PatientDetail, AIAssign, Messages, Ordonnances
```

---

## MVP vs. production

This scaffold intentionally stops short of production. Before real use, address (see cahier des charges §7):

- **Security / health-data compliance** — at-rest encryption, MFA, full audit trail, multi-tenant isolation, and validation against **loi 2004-63 / INPDP** (Tunisia) with legal counsel.
- **Real OCR** and **real LLM affectation** (the two stubs above).
- **File storage** — move uploads to secure object storage; validate types/size; virus scan.
- **Hardening** — rate limiting, refresh tokens, input validation on every endpoint, migrations (Alembic), tests, CI/CD, observability.
- **V2** — assign analyses to nearest lab/radiology (geolocation), patient portal.
```
