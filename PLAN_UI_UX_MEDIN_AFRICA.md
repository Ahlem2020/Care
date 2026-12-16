# Med’in Africa · Implementation plan for the remaining screens

**Start with tickets 01 and 02.** A client should be able to enter « Dakar » on the landing page, see a matching physician, open their profile on a phone, and return to the same results. This is the shortest demonstration that tests whether the site works as one product. Complete ticket 03 before demonstrating medicine verification with arbitrary inputs.

This is a roadmap for design and implementation. Checked-in routes, components and fixtures are the baseline. An unchecked ticket describes future work. Use French for the interface. The English instructions below are written for the implementing agent.

## Source map

| Read | Use it for |
| --- | --- |
| `Med'in Africa — Cahier des charges technique.md` | Product requirements, roles, clinical boundaries and NF acceptance targets. Requirement IDs below refer to this document. |
| `PLAN_MISE_A_JOUR_MEDIN_AFRICA.md` | Existing platform and database delivery sequence. Align new services and migrations with those lots. |
| `DESIGN.md`, `frontend/src/pages/Landing.jsx`, `frontend/src/pages/Landing.css` | Approved direction for visual continuity. Inspect the live homepage at 390 and 1440 CSS pixels before choosing spacing, colors or type. |
| `frontend/src/App.jsx`, `frontend/src/components/Layout.jsx` | Registered paths, lazy imports, access wrappers, navigation and role-specific titles. |
| `frontend/src/main.jsx`, `frontend/src/index.css`, `frontend/src/components/ui.jsx` | Active global stylesheet and available primitives. Check component signatures before passing props. |
| `frontend/src/api.js`, `frontend/src/auth.jsx`, `backend/app/routers/` | Follow each action from click through request and server response. A database model alone does not establish a usable API. |

**Maquette key.** In `maquette/`, all nine JPEGs start with `WhatsApp Image 2026-12-08 at 17.10.19`. Match by the suffix in this table. Use them as composition references. Implement controls, labels, tables and focus states in HTML.

| Suffix | Borrow this pattern |
| --- | --- |
| (1) | Clinician consultation with patient, notes and reviewed AI suggestions in adjacent panels |
| (2) | Physician workday with navigation, waiting room and agenda |
| (3) | Mobile consultation controls and patient follow-up summary |
| (4) | Mobile patient home, guided intake and next step |
| (5) | Medicine verification with input and a distinct result panel |
| (6) | Directory with filters, availability and comparable physician cards |
| (7), (8) | Landing composition and brand wordmark |
| No suffix | Administrative review queue with decisions and aggregate reporting |

## Decisions that apply across tickets

- **Use composition to distinguish tasks.** Directory pages need comparable rows or cards. Forms need one reading column. Clinical screens need a persistent patient context and compact controls. Reserve the large photographic treatment for the homepage. Keep emerald for navigation, warm paper for backgrounds, amber for a primary public action, and explicit text plus icons for status.
- **Use existing styling deliberately.** Start from the landing colors (#0d4939, #faf9f3, #ffc354) and project tokens in index.css. Scope new rules to the screen or shared component. Use the current body typeface, a section heading around 24–32 px and a public page title around 32–48 px. Treat these sizes as design starting points. Keep reading text near 65 characters per line. Distinguish links from plain text without relying on hover.
- **Design for a phone first.** At 320 px use one column, visible field labels, wrapping French labels and touch targets around 44 px. At wider sizes add filters, context or previews only when the task benefits. Dense tables may scroll inside a labeled container. The body must fit the viewport. A sticky header or action bar must leave the focused control visible.
- **Use motion where it clarifies change.** A short public-page reveal or a filter drawer transition is sufficient. Keep search results, errors, medication states and clinical actions immediately readable. Respect reduced motion, keyboard focus and browsers without scroll timelines. Reuse CSS and native browser features before adding dependencies.
- **Represent data honestly.** Use a visible “Démonstration” label for fixtures. Distinguish targets, measured values, zero and unavailable. Show success only after the operation that the copy describes has actually succeeded. If a dependency is missing, implement the usable layout, show the appropriate unavailable state, and name the missing contract in the handoff.
- **Keep existing paths usable.** Preserve query strings, browser Back, refresh, role checks, and the route-level lazy loading in App.jsx. Treat /patients as a physician’s workspace. The proposed patient PWA needs separate routes and permissions.

## Implementation tickets

Paths under `pages/` and `components/` below are relative to `frontend/src/`. Work on one ticket at a time. The “Pass” line is the observable result the next agent must demonstrate.

### 01 · Shared public navigation and page frame

**Files:** pages/Landing.jsx, pages/Landing.css, components/ui.jsx, index.css, App.jsx. Start with one consumer in pages/DoctorDirectory.jsx.

1. Extract the existing public brand, navigation and footer into shared components. Give the landing and a secondary route the same components. Keep one main landmark and a working skip link per page.
2. Add an interior page header with an optional breadcrumb, one H1 and one primary action. Carry the active page into desktop and mobile navigation. Preserve page-specific filters and forms inside the page body.
3. Close the mobile menu after navigation and on Escape. Return focus to its trigger on Escape. Use semantic links for destinations and buttons for toggles. Migrate other pages when their tickets come up.

**Pass:** navigate home → directory → home by keyboard at desktop and phone widths. Check active navigation, Escape, skip link, direct refresh and the original landing search. Capture before/after screenshots of both pages to catch global CSS regressions.

### 02 · Directory and profile as one journey · PAT-03, MED-03

**Routes:** /medecins and /medecin/:slug. **Files:** pages/DoctorDirectory.jsx, pages/DoctorProfile.jsx, App.jsx. **Reference:** (6). **Depends on:** 01.

1. Reconcile both MOCK_DOCTORS collections into one public demo dataset keyed by slug. The list currently has six entries and the profile file has three. Preserve existing slugs and explicitly mark unknown fields unavailable. Keep professional details, verification and availability distinct.
2. Desktop composition: heading → search and count → filter column beside results. Phone composition: search → filter button with active count → cards. Show name, specialty, city, languages and availability in a consistent order. Put the profile link in the same place on each card.
3. Keep q compatible with the homepage. Put country, language, specialty and availability in URL parameters. Restore them on refresh and Back. Make “Effacer les filtres” predictable and offer recovery when a search yields zero matches.
4. Profile composition: identity and verification → practice and languages → appointment action. While booking is unavailable, explain that inline. When country and specialty slugs exist, add the specified canonical /medecin/pays/specialite/nom route and retain the current /medecin/:slug alias. Use structured Physician data only for publishable profiles.

**Pass:** search Dakar from home, apply and remove a language, open the result and go Back. Refresh and verify the search and count. Open all six profile links directly. An unknown slug shows a return to the directory. On mobile, the filter trigger announces its state and receives focus when the drawer closes.

### 03 · Medicine verification · MDC-01 to MDC-04, MDC-06, MDC-07, MDC-10

**Route:** /verifier-medicament. **File:** pages/DrugVerification.jsx. **Reference:** (5). **Priority:** before public demonstration.

1. Replace the existing code-length verdict and random camera code. Separate “Essayer un exemple” using explicit fixtures from manual input for a real box. Unknown input in demo mode must never produce manufacturer authentication.
2. Lead with the labeled code field and country eligibility. Give scanning a secondary action, with manual entry available when the camera is unavailable or denied. Clear the previous result when the code changes. On desktop, show result alongside input. On mobile, place it directly below and announce the update.
3. Distinguish idle, pending, provider unavailable, non-verifiable, confirmed by manufacturer and report acknowledged. Use the specification’s exact result labels. Reserve “suspect, signalement transmis” for confirmed transmission. An unsubmitted report or network error needs its own truthful status.
4. Make the pharmacist/doctor follow-up actionable. Follow MDC-10 for the approved caution copy. For live activation, record the country agreement, manufacturer response, registry/alert checks and anonymous reporting contract. Exclude precise addresses from reporting.

**Pass:** submit an arbitrary eight-character string, a known demo example, an empty input, a denied camera and an offline request. No arbitrary result claims authenticity. No failure says a report was sent. Change codes during a pending check and verify an old response cannot replace the new result.

### 04 · Physician registration and login · MED-01, MED-02

**Files:** pages/DoctorSignup.jsx, pages/Login.jsx, auth.jsx, api.js. **Depends on:** 01 for public navigation.

- **/je-suis-medecin:** retain the four existing steps. Desktop shows progress beside a narrow form. Mobile shows “Étape 2 sur 4” and its title. Put requirements and permitted file types beside each upload. On validation failure, focus the first invalid control. Back preserves the current session’s entries. Review lists each section with a modifier link.
- **/login:** show the active email/password flow, clear password visibility control and one submit button. Separate demo access from real login. Preserve errors and role-based redirects. Implement patient phone OTP and professional MFA only after their server challenge contracts exist.
- The signup page currently simulates submission with a timer. Keep demo walkthroughs free of real identity papers. A live “Dossier reçu” screen needs a stored application ID and status. Keep pending applicants separate from verified clinicians.

**Pass:** complete registration with sample inputs, go back twice, correct one invalid field, and try duplicate submit. Verify an unavailable service gives an honest result. Test incorrect login, each supported role’s successful redirect, and signed-out access to /patients.

### 05 · Public information and trust pages

**Depends on:** 01. Ship each row independently. Run the row’s interaction on phone and desktop.

| Route and file | Build | Pass |
| --- | --- | --- |
| /comment-ca-marche · HowItWorks.jsx | Patient and physician paths with persistent labels. Use the four patient steps, explain the physician’s responsibility for AI output, finish with directory or signup. | Choose each path by keyboard and follow the last action to its matching route. |
| /impact · Impact.jsx | Start with data period and provenance. Separate pilot objectives from illustrative charts. Pair every chart with an accessible value table. Aggregate data only. | A visitor can distinguish the 5,000 consultation target from observed activity. Empty data does not draw an invented trend. |
| /partenaires · Partners.jsx | Group confirmed partnerships by contribution. Use authorized names and logos. Provide a partnership enquiry with organization, contact and message when a receiver exists. Keep an accurate contact option in the interim. | With no confirmed partners the page still explains how to participate. A mail link opens the composer. A form claims receipt only on acknowledgement. |
| /don · Donate.jsx | Narrow donation form with explicit currency, one-off/monthly choice and a summary before checkout. Replace simulated payment success with an identified preview until a provider is connected. | Change interval and amount, enter invalid input, cancel, and simulate provider failure. No receipt or charge confirmation appears for a preview. |
| /blog · Blog.jsx and App.jsx | Put category selection above the editorial list. Existing links point to /blog/:slug, which has no route. Add an article view for supplied, reviewed content with byline, sources and review date. Render preview-only summaries without dead links. | Every visible article link resolves on click and direct refresh. An unknown slug gives a useful return link. No fabricated medical reviewer or publication date. |
| /legal/:page · Legal.jsx | Keep document navigation visible on desktop and compact on mobile. Show version and effective date from approved copy. Keep placeholders out of published legal identity. | Open every supplied document including cookies, check the active title and unknown-key state, and follow a section link on a phone. |

### 06 · Professional shell and clinical work · existing authenticated routes

**Files:** components/Layout.jsx, components/ui.jsx, auth.jsx, api.js and the pages below. **References:** (1), (2). Start with the shell, then make one page change per review.

1. Align the public and professional wordmark. Give the doctor and administrator their role-specific navigation. On a phone, support opening, closing and returning from the menu by keyboard. Keep patient context visible on detail pages. Inspect malformed inline values such as var(--color-ink)) in touched components.
2. Use loading, truly empty, filtered-empty and failed states separately. Give failures a retry action. Keep form drafts on recoverable submission failures. Confirm the server state after a mutation before announcing completion.
3. Keep the existing CareLink billing routes reachable for legacy users. Place change of commercial policy or data migration in a separate product ticket. The free pilot journey must not prompt patients or volunteer doctors to pay for consultation.

| Route and file | Implementation | Pass with synthetic authorized data |
| --- | --- | --- |
| /patients · Patients.jsx | Put search and “Nouveau patient” alongside the heading. Use an accessible patient-name link, compact mobile summary and explicit load failure. | Filter by name and condition. Open a result using Enter, clear a zero-result search, then create one test record. |
| /patients/:id · PatientDetail.jsx | Persistent patient identity above Clinique, Examens, Documents & OCR, Historique and Ordonnances. On mobile keep controls reachable, use structured sections and distinguish draft from final. | Switch patients and all five tabs. A late response for the previous patient must never appear. Save a draft, reopen it, finalize once, and verify read-only status from the server. |
| /ai · AIAssign.jsx | Clearly present the current exam-assignment workflow. Separate the suggestion from the physician’s choice and confirmation. | Request a suggestion, choose a physician, confirm once and verify the assignment. A failed suggestion allows manual recovery where supported. |
| /messages · Messages.jsx | Desktop list and thread; mobile list → thread → back. Show recipient above composer. Preserve typed text on failure and respect reduced motion when scrolling messages. | Switch recipients during a delayed load, send once, disconnect the socket and exercise the REST fallback. Confirm recipient, ordering and no duplicate message. |
| /ordonnances · Ordonnances.jsx | Present reusable templates with a compact list, readable details and labeled fields for creation. Distinguish templates from an individual patient prescription. | Save a template, reload, and open it. No template appears as a signed prescription. |
| /documents · MedicalDocs.jsx | List by document type and patient; use a dedicated editor and print preview. Keep destructive operations separate from save/print. | Type continuously without losing focus. Check create, edit, cancel and print preview with a long name. A failed save retains the entered text. |
| /subscription · Subscription.jsx | Contain the legacy plan, status and history in the legacy workspace. Make simulated checkout explicit. | Existing users can reach history. A failed or simulated payment cannot grant verified payment status. |

### 07 · Admin workspace and operations · ADM-01 to ADM-07

**Files:** components/Layout.jsx, pages/Admin.jsx, pages/Wallet.jsx. **Reference:** unsuffixed administrative JPEG. **Depends on:** 06 shell.

| Existing route | Design and implementation | Pass |
| --- | --- | --- |
| /admin | Keep available metrics with date/context, loading and failure states. Give operational queues prominence as their APIs become available. | A missing metric displays unavailable. No patient detail is exposed by drilling into a metric. |
| /admin/users | Prioritize identity, role and status in the table. Put account creation in a labeled form with validation. | Search or locate a synthetic user, create once, surface a duplicate error and verify refresh. |
| /admin/subscribers | Group legacy subscribers by existing status and show plan details on demand. | Loaded-empty and server-failure states are visually distinct. Existing records remain reachable. |
| /admin/insurance | Company selector and associated documents side by side on desktop, stacked on mobile. | Switching company during a delayed fetch never shows the old company’s files under the new heading. |
| /admin/wallet | Show legacy financial totals with currency, period when supplied, and transaction detail. | Missing amounts differ from zero and test payments are distinguishable from settled ones. |

**New verifier workflow:** design a separate country-scoped queue → applicant dossier → decision history. Separate verification documents from clinical records. Require a reason for refusal, confirm the selected applicant, and handle an already-reviewed application. Add medication report triage, moderation and audit views as their respective APIs land. Validate allowed and denied roles at the server boundary before exposing live records. The existing admin/users table is not a substitute for this workflow.

### 08 · Screens in the maquette that need new product flows

These are future feature tickets. Proposed route names are suggestions. Begin each flow by documenting its actor, required server fields, state transitions, failure responses and access rules. Use isolated synthetic fixtures for the design preview. Integrate only against implemented contracts.

| Order | Flow and layout | Dependency | Demonstrate completion |
| --- | --- | --- | --- |
| A | Patient home and account, centered on “Consulter maintenant”, upcoming visit, records and consent controls. Use (4). | Patient role and OTP, separate revocable consents, own-record access and audit. PAT-01, 02, 09, 14. | A patient can enter their own workspace, inspect or revoke each consent, and exercise the documented data request flow. |
| B | Guided intake → appropriate next step → booking or waiting list. One question per mobile screen, clear Back, timezone beside slots. Use (4) and (6). | Clinical rules approved for PAT-04, availability, booking conflict handling and reminder service for PAT-05, 06. | Two clients request the same slot. One confirmation results, the other can choose another slot. An approved urgent fixture follows its escalation path. |
| C | Verified physician dashboard with today’s waiting room, agenda and availability. Use (2). | Verification, recurring slots, queue and role-scoped summaries. MED-02, 04, 05. | Empty and busy days work. A timezone change preserves the appointment instant. A pending applicant cannot enter consultation. |
| D | Live consultation, clinician notes and patient follow-up. Use (1) and (3). Phone shows one workspace at a time; desktop can show call beside notes. Label AI drafts and expose accept, edit and reject. | Session service, authorized uploads, media fallback, reviewed suggestions and signed prescription service. PAT-07, 08, 10; MED-06–08. | On a controlled unstable connection, move from video to audio to messaging in the same session. Draft survives; only physician-approved output reaches the patient. A signed PDF and QR are shown after issuance. |

## Verification and handoff

1. **Baseline.** Record route, viewport, account role, fixture or API source and current defect. Use synthetic data for screenshots. Start from the current working tree and preserve unrelated changes.
2. **Run locally.** From the repo root run `cd frontend && npm run dev` if the dev server is stopped. Open the URL printed by Vite. For protected pages, start the existing backend and local PostgreSQL using README.md. Check the specific page request and response. A working homepage alone does not validate the API.
3. **After editing.** Run `cd frontend && npm run build` from the repo root. Test the ticket’s Pass scenario through the normal UI, then direct-load its URL, reload and use browser Back. Record a screenshot at 390 and 1440 px; check overflow at 320 and the layout change at 768. Test the primary task with keyboard only, 200% zoom, reduced motion, and a failed or slow request. Use an isolated test account for mutations.
4. **Before claiming pilot readiness.** Measure a cold production load with compression, fonts and images included. NF-01 targets under 150 KB for public pages and 300 KB for the PWA. NF-02 targets homepage LCP under 4 seconds on slow 3G. Record device, network profile, route and measured bytes/time. Exercise French, English and Arabic RTL, accessibility including audio/pictogram support, and the browser/device matrix in NF-08–10. Record missing locales, services or devices as unverified.
5. **Report.** Give changed files, route, screenshots, working test cases, outstanding dependencies and the next ticket. A clickable preview demonstrates the design. Production completion requires the specified service response and end-to-end evidence.

## Copy this assignment into a fresh coding session

> Implement ticket 02 from PLAN_UI_UX_MEDIN_AFRICA.md after checking the status of ticket 01. Read the named files, inspect maquette (6), and reproduce the Dakar search from the homepage before editing. Keep existing routes and French labels. Use the public demo fixtures. Make the smallest changes that complete the directory-to-profile journey and its failure states. Run the ticket’s Pass scenario, build the frontend and check mobile and desktop. In your final report list each check as passed, failed or unverified, with the reason. Identify missing backend contracts explicitly. Stop after this ticket.

For the first session, substitute **ticket 01**, **maquette (7) and (8)** and **home → directory → home**. For subsequent sessions substitute the ticket, reference and Pass scenario together.
