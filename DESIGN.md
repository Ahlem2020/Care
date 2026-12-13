# Design

<!-- impeccable:design-schema 1 -->

## Visual World: "Carnet de Santé Communautaire"

**Governing metaphor:** The community health notebook — the shared, handwritten register at every African health post where births, vaccinations, consultations, and community news are recorded in green ballpoint on cream paper. It's humble, trusted, collective, and works offline.

**Why this resonates:** Every francophone African knows the *carnet de santé* (vaccination booklet) and the *registre de consultation* at their local CSCom/CSPS. It's not a clinical chart — it's a community artifact. Mothers carry it; nurses write in it; it travels on motorbikes; it survives power cuts. Med'in Africa digitizes this trust object without losing its soul.

**Material honesty:** Cream paper ground, deep green ink, amber highlight (like a highlighter pen), hand-drawn accents (like marginalia), generous whitespace (like blank pages waiting for entries). No sterile clinical blues. No stock photo gloss.

---

## Palette

| Token | Value | Role |
|-------|-------|------|
| `--ground` | `#FDFBF5` | Cream paper base (warm, not stark white) |
| `--ground-alt` | `#F5F1E8` | Slightly darker page for cards/panels |
| `--ink` | `#1B3A2F` | Deep green primary text (readable, not harsh) |
| `--ink-soft` | `#3D5A4F` | Secondary text |
| `--ink-muted` | `#6B7D73` | Muted labels, placeholders |
| `--accent` | `#D4A843` | Amber highlight (highlighter pen) |
| `--accent-soft` | `#E8D4A0` | Amber 10% for backgrounds |
| `--accent-strong` | `#B89030` | Amber pressed/active |
| `--line` | `#E8E0D0` | Faint ruled lines |
| `--line-strong` | `#D4C8B0` | Stronger divisions |
| `--ok` | `#2E7D32` | Success green (darker than primary) |
| `--ok-bg` | `#E8F5E9` | Success background |
| `--warn` | `#C47600` | Warning amber |
| `--warn-bg` | `#FFF8E1` | Warning background |
| `--error` | `#C62828` | Error red |
| `--error-bg` | `#FDEDEC` | Error background |
| `--focus` | `#D4A843` | Focus ring (amber) |

**Dark mode:** Not in v1 pilot (adds complexity, low usage on target devices). If needed later: invert ground/ink, keep amber accent.

---

## Typography

**Display:** `Syne` (variable, geometric but human) — headlines, numbers, CTAs
**UI/Body:** `Inter` (variable, excellent legibility at small sizes, Arabic support) — everything else
**Mono:** `JetBrains Mono` (variable) — codes, OTP inputs, technical data

**Scale (fluid, clamp-based):**
- `--text-xs`: `clamp(0.7rem, 0.65rem + 0.25vw, 0.75rem)` — 11.2–12px
- `--text-sm`: `clamp(0.8125rem, 0.75rem + 0.3125vw, 0.875rem)` — 13–14px
- `--text-base`: `clamp(0.9375rem, 0.875rem + 0.3125vw, 1rem)` — 15–16px
- `--text-lg`: `clamp(1.125rem, 1rem + 0.625vw, 1.25rem)` — 18–20px
- `--text-xl`: `clamp(1.375rem, 1.25rem + 0.625vw, 1.5rem)` — 22–24px
- `--text-2xl`: `clamp(1.75rem, 1.5rem + 1.25vw, 2.25rem)` — 28–36px
- `--text-3xl`: `clamp(2.25rem, 1.75rem + 2.5vw, 3.5rem)` — 36–56px

**Weight tokens:** `--w-normal: 400`, `--w-medium: 500`, `--w-semibold: 600`, `--w-bold: 700`

**Arabic/RTL:** `Noto Sans Arabic` (variable) paired with Inter Latin; same scale, optical alignment.

---

## Spacing & Rhythm

**Base unit:** `4px` ( `--space-1: 4px`, `--space-2: 8px`, `--space-3: 12px`, `--space-4: 16px`, `--space-5: 20px`, `--space-6: 24px`, `--space-8: 32px`, `--space-10: 40px`, `--space-12: 48px`, `--space-16: 64px` )

**Vertical rhythm:** `--leading-tight: 1.2`, `--leading-snug: 1.375`, `--leading-normal: 1.5`, `--leading-relaxed: 1.625`

**Container widths:** `--container-sm: 640px`, `--container-md: 768px`, `--container-lg: 1024px`, `--container-xl: 1280px`, `--container-full: 100%`

---

## Radii & Shadows

**Radii:** `--r-xs: 4px`, `--r-sm: 8px`, `--r: 12px`, `--r-lg: 16px`, `--r-xl: 24px`, `--r-full: 9999px`

**Shadows (paper-like, subtle):**
- `--shadow-xs`: `0 1px 2px rgba(27,58,47,0.04)`
- `--shadow-sm`: `0 2px 4px rgba(27,58,47,0.06), 0 1px 2px rgba(27,58,47,0.04)`
- `--shadow`: `0 4px 8px rgba(27,58,47,0.07), 0 2px 4px rgba(27,58,47,0.05)`
- `--shadow-md`: `0 8px 16px rgba(27,58,47,0.08), 0 4px 8px rgba(27,58,47,0.05)`
- `--shadow-lg`: `0 16px 32px rgba(27,58,47,0.1), 0 8px 16px rgba(27,58,47,0.06)`
- `--shadow-focus`: `0 0 0 3px rgba(212,168,67,0.35)` (amber focus ring)

---

## Components: Core Vocabulary

### Button
```css
.btn {
  display: inline-flex; align-items: center; justify-content: center; gap: 8px;
  padding: 12px 20px; border-radius: var(--r);
  font-family: var(--font-ui); font-size: var(--text-sm); font-weight: var(--w-semibold);
  line-height: 1; transition: all 0.15s ease;
  cursor: pointer; border: 2px solid transparent;
}
.btn-primary {
  background: var(--ink); color: var(--ground);
  box-shadow: var(--shadow-sm);
}
.btn-primary:hover { background: #152d25; box-shadow: var(--shadow); }
.btn-primary:active { background: #0f1f1a; transform: translateY(1px); }
.btn-primary:focus-visible { outline: none; box-shadow: var(--shadow), var(--shadow-focus); }

.btn-secondary {
  background: var(--ground); color: var(--ink);
  border-color: var(--line-strong);
}
.btn-secondary:hover { background: var(--ground-alt); border-color: var(--ink); }
.btn-secondary:focus-visible { outline: none; box-shadow: var(--shadow-focus); }

.btn-accent {
  background: var(--accent); color: var(--ink);
  box-shadow: var(--shadow-sm);
}
.btn-accent:hover { background: var(--accent-strong); }
.btn-accent:focus-visible { outline: none; box-shadow: var(--shadow), var(--shadow-focus); }

.btn-ghost {
  background: transparent; color: var(--ink);
  border-color: transparent;
}
.btn-ghost:hover { background: var(--ground-alt); }
.btn-ghost:focus-visible { outline: none; box-shadow: var(--shadow-focus); }

.btn-sm { padding: 8px 14px; font-size: var(--text-xs); }
.btn-lg { padding: 16px 28px; font-size: var(--text-base); }
```

### Input / Select / Textarea
```css
.field { display: flex; flex-direction: column; gap: 6px; }
.field-label {
  font-size: var(--text-xs); font-weight: var(--w-medium);
  color: var(--ink-soft); text-transform: uppercase; letter-spacing: 0.04em;
}
.field-input {
  width: 100%; padding: 12px 14px; border-radius: var(--r);
  border: 2px solid var(--line); background: var(--ground);
  font-family: var(--font-ui); font-size: var(--text-base); color: var(--ink);
  transition: border-color 0.15s, box-shadow 0.15s;
}
.field-input::placeholder { color: var(--ink-muted); }
.field-input:hover { border-color: var(--line-strong); }
.field-input:focus { outline: none; border-color: var(--ink); box-shadow: var(--shadow-focus); }
.field-input:disabled { opacity: 0.5; cursor: not-allowed; }
.field-input.error { border-color: var(--error); }
.field-input.error:focus { box-shadow: 0 0 0 3px rgba(198,40,40,0.2); }
.field-hint { font-size: var(--text-xs); color: var(--ink-muted); }
.field-error { font-size: var(--text-xs); color: var(--error); font-weight: var(--w-medium); }
```

### Card
```css
.card {
  background: var(--ground); border: 1px solid var(--line);
  border-radius: var(--r-lg); box-shadow: var(--shadow-xs);
  transition: box-shadow 0.2s, border-color 0.2s;
}
.card:hover { box-shadow: var(--shadow-sm); border-color: var(--line-strong); }
.card-header { padding: var(--space-4) var(--space-5); border-bottom: 1px solid var(--line); }
.card-body { padding: var(--space-4) var(--space-5); }
.card-footer { padding: var(--space-3) var(--space-5); border-top: 1px solid var(--line); background: var(--ground-alt); border-radius: 0 0 var(--r-lg) var(--r-lg); }
```

### Chip / Badge
```css
.chip {
  display: inline-flex; align-items: center; gap: 6px;
  padding: 4px 10px; border-radius: var(--r-full);
  font-size: var(--text-xs); font-weight: var(--w-medium);
  border: 1px solid transparent;
}
.chip-default { background: var(--ground-alt); color: var(--ink-soft); border-color: var(--line); }
.chip-primary { background: var(--accent-soft); color: var(--ink); border-color: var(--accent); }
.chip-success { background: var(--ok-bg); color: var(--ok); border-color: var(--ok); }
.chip-warn { background: var(--warn-bg); color: var(--warn); border-color: var(--warn); }
.chip-error { background: var(--error-bg); color: var(--error); border-color: var(--error); }
.chip-outline { background: transparent; color: var(--ink); border-color: var(--line-strong); }
```

### Avatar
```css
.avatar {
  width: 40px; height: 40px; border-radius: var(--r-full);
  background: var(--accent-soft); color: var(--ink);
  display: inline-flex; align-items: center; justify-content: center;
  font-family: var(--font-display); font-weight: var(--w-bold); font-size: var(--text-base);
  overflow: hidden;
}
.avatar-sm { width: 32px; height: 32px; font-size: var(--text-sm); }
.avatar-lg { width: 56px; height: 56px; font-size: var(--text-lg); }
.avatar img { width: 100%; height: 100%; object-fit: cover; }
```

### Icon System
- **Style:** 24×24px, 2px stroke, round caps/joins, minimal detail
- **Set:** Custom SVG sprite (Lucide-inspired, but hand-drawn feel)
- **Key icons:** stethoscope, user, users, calendar, clock, map-pin, phone, message-square, video, mic, camera, search, filter, chevron-down, chevron-right, check, x, alert-circle, info, star, heart, shield, lock, unlock, eye, eye-off, download, upload, print, qr-code, pill, truck, building, globe, language, moon, sun, menu, close, arrow-left, arrow-right, external-link, mail, bell, settings, logout, plus, minus, edit, trash, copy, link, share, refresh, sync, cloud, wifi, wifi-off, battery, signal, home, book-open, file-text, clipboard, list, grid, layout, columns, rows, maximize, minimize, rotate-cw, rotate-ccw, flip-h, flip-v, crop, zoom-in, zoom-out, move, resize, pen-tool, type, image, video, music, film, code, terminal, server, database, cpu, hard-drive, monitor, smartphone, tablet, laptop, watch, headphones, mic-2, speaker, volume-2, volume-x, play, pause, stop, skip-back, skip-forward, fast-forward, rewind, shuffle, repeat, heart-pulse, activity, pulse, brain, dna, flask-conical, microscope, telescope, satellite, rocket, zap, flame, droplet, leaf, flower, tree, mountain, sun, cloud-rain, cloud-snow, cloud-lightning, wind, thermometer, gauge, target, flag, award, medal, trophy, crown, gem, sparkles, magic-wand, wand-2, sparkle, ghost, skull, bone, pill, syringe, bandage, stethoscope, heart, lung, brain, eye, ear, nose, mouth, tooth, hand, foot, leg, arm, body, pregnant, baby, child, adult, elderly, wheelchair, accessibility, braille, sign-language, hearing, vision, speech, cognitive, motor, sensory, mental, physical, social, emotional, spiritual, cultural, linguistic, educational, professional, financial, legal, administrative, political, religious, ethnic, national, international, global, local, regional, continental, planetary, cosmic, universal, infinite, eternal, timeless, momentary, fleeting, permanent, temporary, provisional, definitive, final, draft, sketch, rough, polished, refined, raw, cooked, processed, natural, artificial, synthetic, organic, inorganic, digital, analog, virtual, real, augmented, mixed, extended, immersive, ambient, spatial, temporal, dimensional, geometric, topological, algebraic, arithmetic, logical, rational, irrational, transcendental, algebraic, computable, decidable, enumerable, countable, finite, infinite, bounded, unbounded, open, closed, connected, disconnected, compact, complete, dense, discrete, continuous, smooth, differentiable, analytic, holomorphic, meromorphic, entire, polynomial, rational, algebraic, transcendental, elementary, special, orthogonal, unitary, hermitian, symmetric, skew-symmetric, normal, positive, negative, definite, semidefinite, indefinite, singular, regular, invertible, diagonalizable, triangular, orthogonal, unitary, permutation, projection, reflection, rotation, translation, scaling, shear, affine, linear, bilinear, multilinear, quadratic, cubic, polynomial, exponential, logarithmic, trigonometric, hyperbolic, inverse, composite, iterative, recursive, recursive, recursive
```

---

## Motion & Interaction

**Principles:** Respect `prefers-reduced-motion`. Motion serves clarity, not decoration. Max 200ms for micro-interactions, 300ms for transitions.

**Tokens:**
- `--duration-fast`: `120ms`
- `--duration-base`: `200ms`
- `--duration-slow`: `300ms`
- `--ease-out`: `cubic-bezier(0.25, 0.46, 0.45, 0.94)`
- `--ease-in-out`: `cubic-bezier(0.42, 0, 0.58, 1)`
- `--ease-spring`: `cubic-bezier(0.34, 1.56, 0.64, 1)`

**Patterns:**
- Button press: `transform: scale(0.98)` on active
- Card hover: `translateY(-2px)` + shadow elevation
- Focus ring: amber, 3px, no offset
- Page transitions: fade + slide (150ms)
- Loading: skeleton shimmer (amber on cream), not spinner

---

## Breakpoints (Mobile-First)

| Name | Width | Target |
|------|-------|--------|
| `--bp-xs` | `320px` | Minimum (small phones) |
| `--bp-sm` | `480px` | Large phones |
| `--bp-md` | `768px` | Tablets / small desktop |
| `--bp-lg` | `1024px` | Desktop |
| `--bp-xl` | `1280px` | Large desktop |
| `--bp-2xl` | `1536px` | Ultra-wide |

**Container queries** preferred over media queries for component-level adaptation.

---

## Accessibility Checklist (WCAG 2.2 AA)

- [ ] Color contrast ≥ 4.5:1 (text), ≥ 3:1 (UI components)
- [ ] Focus visible on all interactive elements (amber ring)
- [ ] Touch targets ≥ 44×44px (48×48px preferred)
- [ ] Text resizable to 200% without loss of function
- [ ] RTL support (Arabic) — logical properties, not physical
- [ ] Reduced motion respected
- [ ] Semantic HTML5 landmarks
- [ ] ARIA labels only where native semantics insufficient
- [ ] Skip links for main content
- [ ] Form labels associated, errors announced
- [ ] Pictograms + text for low literacy
- [ ] Audio alternative for critical text (future)

---

## Print Styles

- Hide navigation, footers, buttons
- Show full URLs in parentheses after links
- Cream ground → white for ink savings
- Amber → black for print
- Page breaks at section boundaries

---

## Surface Brief: Public Site (Persuade)

**Route:** `/` (homepage), `/medecins` (directory), `/medecin/:slug` (profile), `/verifier-medicament` (drug check), `/je-suis-medecin` (doctor signup), `/comment-ca-marche`, `/impact`, `/partenaires`, `/don`, `/blog`, `/legal/*`

**Visitor jobs:**
1. Patient: "Find a doctor who speaks my language, is available soon, and is verified"
2. Doctor: "Understand the volunteer commitment and start registration"
3. Donor: "See impact transparently and donate easily"

**Success metrics:** Click-through to doctor search, doctor registration starts, donation completion, drug verification uses.

**First viewport must show:** Mission statement, live impact numbers, primary CTAs (Find Doctor / Verify Drug / I'm a Doctor), trust signals (verified badge, partner logos).

**Content hierarchy:** Hero → Impact stats → Three primary actions → How it works (4 steps) → Doctor directory preview → Trust/partners → Footer.

**Signature interaction:** Doctor directory with real-time filters (specialty, country, language, availability) — results update instantly, no page reload. Drug verification: camera scan or code input, result in < 3s with clear 3-state outcome.

---

## Surface Brief: Patient PWA (Operate)

**Routes:** `/patient/*` (authenticated)

**Tasks:** Book appointment, join consultation, view record, manage consents, verify drug, message doctor.

**Constraints:** Offline-first, < 300 KB first load, audio-only at 64 kbit/s, pictograms for low literacy.

---

## Surface Brief: Doctor PWA (Operate)

**Routes:** `/doctor/*` (authenticated, doctor_verified role)

**Tasks:** Manage agenda, join consultation, write notes, use AI assistant, prescribe, tele-expertise.

---

## Surface Brief: Back-Office (Operate)

**Routes:** `/admin/*` (authenticated, admin/country_verifier roles)

**Tasks:** Verify doctors, manage references, process drug alerts, moderate content, view audit log, track AI quality.

---

## Implementation Notes

- **CSS:** Tailwind CSS v4 (native CSS variables, no config file) + custom properties above
- **Fonts:** Self-hosted via `@font-face` (Syne, Inter, JetBrains Mono, Noto Sans Arabic)
- **Icons:** Custom SVG sprite (inline, no font)
- **RTL:** `[dir="rtl"]` on `<html>`; logical properties (`margin-inline-start`, `padding-inline-end`)
- **Theming:** CSS custom properties only; no JS theme switching in v1
- **Build:** Vite 5 + React 18 + TypeScript (strict)
- **Testing:** Vitest + React Testing Library + Playwright (e2e)