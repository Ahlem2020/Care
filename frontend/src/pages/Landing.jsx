import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { dashboardPath, useAuth } from '../auth';
import { api } from '../api';
import { Icon, DoctorAvatar, Avatar } from '../components/ui';
import { DEMO_DOCTORS } from '../data/doctors';
import useLandingMotion from './useLandingMotion';
import { PublicHeader, PublicFooter } from '../components/PublicChrome';
import teleconsultation from '../assets/teleconsultation.webp';
import soins from '../assets/soins.webp';

const languages = [...new Set(DEMO_DOCTORS.flatMap(d => d.languages))];
/* Simulation de pré-triage : symptôme → spécialité d’orientation (démonstration). */
const SYMPTOMS = [
  ['Fièvre', 'Médecine générale'],
  ['Toux', 'Médecine générale'],
  ['Douleur thoracique', 'Cardiologie'],
  ['Essoufflement', 'Cardiologie'],
  ['Enfant malade', 'Pédiatrie'],
  ['Problème de peau', 'Dermatologie'],
  ['Maux de tête, vertiges', 'Neurologie'],
  ['Suivi de grossesse', 'Gynécologie-Obstétrique'],
];
const URGENT_SYMPTOMS = ['Douleur thoracique', 'Essoufflement'];
/* Priorité d’orientation deterministe : le cardiaque prime, comme en pré-triage réel. */
const MATCH_ORDER = ['Cardiologie', 'Pédiatrie', 'Gynécologie-Obstétrique', 'Neurologie', 'Dermatologie', 'Médecine générale'];
const DURATIONS = ["Aujourd’hui", 'Depuis quelques jours', "Plus d’une semaine"];
const STEP_LABELS = [
  ['Vos symptômes', 'Ce qui vous préoccupe'],
  ['Le contexte', 'Durée et langue'],
  ['Votre médecin', 'Proposition de démonstration'],
];
const questions = [
  ['Puis-je prendre rendez-vous ici ?', 'Dans l’annuaire, filtrez les médecins avec des créneaux disponibles. Sélectionnez un horaire sur le profil, puis confirmez depuis votre compte patient. Les comptes de démonstration servent uniquement aux essais.'],
  ['Comment trouver un médecin qui parle ma langue ?', 'Sur la carte des médecins, choisissez votre langue pour afficher les profils correspondants.'],
  ['Combien coûte une consultation ?', 'Le pilote vise des consultations gratuites avec des bénévoles. Votre opérateur peut facturer les données mobiles.'],
  ['Et si ma connexion est limitée ?', 'Le projet prévoit un mode audio pour les faibles débits. Vous pouvez essayer les deux modes dans notre aperçu de consultation.'],
];

export default function Landing() {
  const root = useRef(null);
  const nav = useNavigate();
  const { user } = useAuth();
  useLandingMotion(root);

  function submitSearch(event) {
    event.preventDefault();
    const q = event.currentTarget.elements.q.value.trim();
    nav(q ? '/medecins?q=' + encodeURIComponent(q) : '/medecins');
  }

  return (
    <div className="motion-landing" ref={root} id="accueil" tabIndex={-1}>
      <PublicHeader landing />
      <main id="main-content" tabIndex={-1}>
        {/* Hero */}
        <section className="ml-hero">
          <img className="ml-mural" src={teleconsultation} alt="" fetchpriority="high" />
          <div className="ml-wrap">
            <div className="ml-label"><i /> Téléconsultation solidaire en Afrique</div>
            <h1><span>Un médecin,</span> <span>à votre <em>écoute.
              <svg viewBox="0 0 350 48" aria-hidden="true"><path d="M5 32Q50 25 89 25L110 24L121 15L132 40L147 4L160 31L171 21Q270 15 345 23" /></svg>
            </em></span></h1>
            <p>Trouvez un médecin qui parle votre langue et découvrez comment préparer une consultation à distance.</p>
            <form onSubmit={submitSearch} role="search" aria-label="Trouver un médecin">
              <Icon name="search" size={22} />
              <input name="q" aria-label="Nom, spécialité ou ville" type="search" placeholder="Nom, spécialité ou ville" />
              <button className="ml-button">Rechercher <Icon name="arrow-right" size={17} /></button>
            </form>
            <a className="ml-discover" href="#reseau"><Icon name="chevron-down" size={20} /> Explorer la carte</a>
          </div>
        </section>
        <Network />
        <CallPreview />
        <TriageSim />
        <MedicinePreview />
        <section className="ml-faq" id="questions" tabIndex={-1}>
          <div className="ml-wrap">
            <div>
              <h2 data-reveal>Avant de vous lancer.</h2>
              <Link to="/comment-ca-marche" className="ml-more" data-reveal data-reveal-delay="0.08">Le guide patient <Icon name="arrow-right" size={17} /></Link>
            </div>
            <div>{questions.map(([q, answer]) => <details key={q}>
              <summary>{q}</summary><p>{answer}</p>
            </details>)}</div>
          </div>
        </section>
        <section className="ml-cta">
          <div className="ml-wrap">
            <div className="ml-cast" aria-hidden="true">
              {['patient', 'doctor', 'patient', 'doctor', 'patient'].map((role, i) =>
                <Avatar role={role} gender={i % 2 ? 'M' : 'F'} variant={[4, 1, 2, 3, 1][i]} key={i} size={100} />)}
            </div>
            <h2 data-reveal>La santé nous rapproche.</h2>
            <div className="ml-actions" data-reveal data-reveal-delay="0.1">
              <Link to={dashboardPath[user?.role] || '/register'} className="ml-button">{user ? 'Mon espace' : 'Créer mon compte patient'} <Icon name="arrow-right" size={18} /></Link>
              <Link to="/je-suis-medecin" className="ml-more">Devenir médecin bénévole <Icon name="arrow-right" size={18} /></Link>
            </div>
          </div>
        </section>
      </main>

      <PublicFooter />
    </div>
  );
}

// Approximate city positions on the illustrated map, in SVG viewBox coordinates.
const points = {
  Tunis: [201, 44], Casablanca: [95, 63], Dakar: [37, 172],
  Bamako: [92, 184], Abidjan: [116, 228], Kinshasa: [232, 286],
  Alger: [150, 52], Lagos: [168, 218], Douala: [200, 258],
  Kigali: [271, 308], Nairobi: [330, 302], Antananarivo: [418, 352],
};
const coast = 'M36 167L47 143 43 126 65 105 71 83 91 66 107 58 113 47 129 48 145 40 177 39 198 35 207 47 202 55 216 63 230 64 250 74 259 62 272 61 291 69 315 71 332 69 348 98 363 122 376 144 398 180 414 187 449 175 436 204 403 229 391 248 389 271 379 300 384 325 366 341 349 351 352 376 335 388 329 418 311 447 293 459 272 469 253 466 246 446 234 428 232 398 214 365 219 343 213 330 216 313 194 292 188 275 194 249 181 235 168 234 152 220 131 227 111 229 96 233 72 220 53 205 46 186Z M420 330L433 315 436 338 422 386 406 395 399 378 406 351Z';

function Network() {
  const [language, setLanguage] = useState('');
  const [index, setIndex] = useState(0);
  const [hold, setHold] = useState(false);
  const touchedAt = useRef(0);
  const profiles = DEMO_DOCTORS.filter(d => !language || d.languages.includes(language));
  const doctor = profiles[index];
  const touch = () => { touchedAt.current = Date.now(); };
  const page = delta => { touch(); setIndex(i => (i + delta + profiles.length) % profiles.length); };

  /* Carrousel vivant : avance seul (5 s) sauf survol, focus, interaction
     récente (< 8 s), onglet caché ou reduced-motion. */
  useEffect(() => {
    if (hold || profiles.length < 2) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const id = setInterval(() => {
      if (document.visibilityState !== 'visible' || Date.now() - touchedAt.current < 8000) return;
      setIndex(i => (i + 1) % profiles.length);
    }, 5000);
    return () => clearInterval(id);
  }, [hold, language, profiles.length]);

  return <section className="ml-network" id="reseau" tabIndex={-1}
    onMouseEnter={() => setHold(true)} onMouseLeave={() => setHold(false)}
    onFocus={() => setHold(true)}
    onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setHold(false); }}>
    <div className="ml-wrap">
      <div className="ml-network-copy">
        <h2 data-reveal>Dans votre langue.</h2>
        <p data-reveal data-reveal-delay="0.08">Explorez les profils de démonstration par ville ou par langue.</p>
        <label className="ml-filter" data-reveal data-reveal-delay="0.16">
          <Icon name="languages" size={22} />
          <select value={language} aria-label="Langue de consultation" onChange={event => {
            touch();
            setLanguage(event.target.value);
            setIndex(0);
          }}>
            <option value="">Toutes les langues</option>
            {languages.map(lang => <option key={lang}>{lang}</option>)}
          </select>
          <Icon name="chevron-down" size={18} />
        </label>
      </div>
      <div className="ml-atlas">
        <svg viewBox="0 0 480 490" aria-hidden="true">
          <defs>
            <pattern id="atlas-dots" width="7" height="7" patternUnits="userSpaceOnUse">
              <circle cx="3.5" cy="3.5" r="1.6" fill="#73c1a1" />
            </pattern>
          </defs>
          <path d={coast} fill="url(#atlas-dots)" />
          <g className="ml-routes" fill="none" stroke="#ffcc5b" strokeWidth="1.8">
            <path id="ml-route-main" d="M37 172Q36 85 95 63Q137 11 201 44Q95 56 92 184Q107 200 116 228Q199 205 232 286" />
            <path d="M37 172Q88 149 116 228M201 44Q320 168 232 286" />
          </g>
          <circle id="ml-route-dot" r="6" fill="#ffbe39" stroke="#0b382e" strokeWidth="2.5" opacity="0" />
        </svg>
        {DEMO_DOCTORS.map(d => {
          const [x, y] = points[d.city];
          const number = profiles.indexOf(d);
          return <button type="button" key={d.id} className="ml-pin" data-city={d.city}
            style={{ left: x / 480 * 100 + '%', top: y / 490 * 100 + '%' }}
            disabled={number < 0} aria-pressed={doctor === d} onClick={() => { touch(); setIndex(number); }}>
            <span>{d.city}</span>
          </button>;
        })}
      </div>
      <div className="ml-directory">
        <div aria-live="polite" aria-atomic="true">
          <Link className="ml-profile" key={doctor.id} to={'/medecin/' + doctor.slug}>
            <DoctorAvatar gender={doctor.gender} name="" src={doctor.avatar} size={76} />
            <div><h3>{doctor.name}</h3><p>{doctor.specialties[0]} · {doctor.city}</p>
              <small>{doctor.languages.join(' · ')}</small></div>
            <Icon name="arrow-right" size={24} />
          </Link>
        </div>
        <div className="ml-pagination">
          <Link to={language ? '/medecins?examples=1&language=' + encodeURIComponent(language) : '/medecins'}>Voir l’annuaire</Link>
          <span className="ml-pager-num" key={language + index}>{index + 1} / {profiles.length}</span>
          <button disabled={profiles.length === 1} onClick={() => page(-1)} aria-label="Profil précédent"><Icon name="arrow-left" size={18} /></button>
          <button disabled={profiles.length === 1} onClick={() => page(1)} aria-label="Profil suivant"><Icon name="arrow-right" size={18} /></button>
        </div>
      </div>
    </div>
  </section>;
}

function CallPreview() {
  const [audio, setAudio] = useState(false);
  return <section className="ml-call" id="parcours" tabIndex={-1}>
    <div className="ml-wrap">
      <div className="ml-stage" data-audio={audio} aria-hidden="true">
        <svg viewBox="0 0 600 600" className="ml-rings">
          {[185, 235, 290].map(r => <circle key={r} cx="300" cy="300" r={r} />)}
          <path d="M0 303H60L78 278L94 338L111 231L128 303H455L477 272L491 321L515 245L531 303H600" />
        </svg>
        <div className="ml-phone">
          <div className="ml-screen" key={audio}>
            <div className="ml-lens" />
            <img src={soins} loading="lazy" alt="" />
            <div className="ml-sound">
              {Array.from({ length: 27 }, (_, i) => <i key={i} style={{ '--i': i, height: (15 + 80 * Math.sin(i * 7.3) ** 2) + '%' }} />)}
            </div>
            <div className="ml-controls"><Icon name="mic" /><Icon name="phone" /><Icon name={audio ? 'mic-off' : 'video'} /></div>
          </div>
        </div>
      </div>
      <div className="ml-mode">
        <h2 data-reveal>Et si le réseau ralentit ?</h2>
        <p data-reveal data-reveal-delay="0.08">Quand la vidéo se coupe, l’audio peut suffire pour échanger avec le médecin. Essayez les deux modes du projet pilote.</p>
        <div role="group" aria-label="Mode de démonstration" data-reveal data-reveal-delay="0.16">
          <button aria-pressed={!audio} onClick={() => setAudio(false)}><Icon name="video" size={20} />Vidéo</button>
          <button aria-pressed={audio} onClick={() => setAudio(true)}><Icon name="mic" size={20} />Audio</button>
        </div>
        <p className="ml-caption" role="status">{audio ? 'Audio seul · L’image laisse place au son pour réduire le débit.' : 'Vidéo · Vous voyez le médecin pendant l’échange.'}</p>
        <small>Simulation sans accès à votre caméra ni à votre micro.</small>
        <Link className="ml-more" to="/blog/teleconsultation-3g-mode-emploi">Préparer un appel en 3G <Icon name="arrow-right" size={17} /></Link>
      </div>
    </div>
  </section>;
}

function MedicinePreview() {
  const [example, setExample] = useState(null);
  const [count, setCount] = useState(null);
  const [scanned, setScanned] = useState(false);
  const [unavailable, setUnavailable] = useState(false);

  useEffect(() => {
    let alive = true;
    api.drugSearch({ q: 'Paracétamol', limit: 1 })
      .then(data => {
        if (!alive) return;
        if (data.catalogue?.product_count) setCount(data.catalogue.product_count);
        setExample(data.results?.[0] || null);
        setUnavailable(!data.results?.length);
      })
      .catch(() => {
        if (alive) setUnavailable(true);
      });
    return () => { alive = false; };
  }, []);

  const label = example?.brand_name || 'Registre national';
  const verifyHref = example
    ? `/verifier-medicament?q=${encodeURIComponent(example.brand_name)}`
    : '/verifier-medicament';

  return <section className="ml-scan" id="medicaments" tabIndex={-1}>
    <div className="ml-wrap">
      <div className="ml-scanner" aria-hidden="true">
        <div className="ml-box">
          <div className="ml-box-art"><img src={soins} alt="" loading="lazy" /></div>
          <div className="ml-box-label"><Icon name="qr-code" size={54} /><span className="ml-box-brand">{label}</span></div>
        </div>
        <svg viewBox="0 0 320 240" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round">
          <path d="M4 45V15Q4 4 15 4H45M275 4H305Q316 4 316 15V45M316 195V225Q316 236 305 236H275M45 236H15Q4 236 4 225V195" />
        </svg>
        <div className="ml-laser" key={String(scanned)} data-scanned={scanned} />
      </div>
      <div>
        <h2 data-reveal>Un code sur la boîte ?</h2>
        <p data-reveal data-reveal-delay="0.08">Le registre national permet de retrouver une présentation et son AMM. Il ne remplace jamais l’authentification du fabricant : sans partenaire connecté, le résultat reste « non vérifiable ».</p>
        {count ? <p className="ml-scan-note" data-reveal data-reveal-delay="0.1">{count.toLocaleString('fr-FR')} présentations réelles importées.</p> : null}
        <div className="ml-scan-actions" data-reveal data-reveal-delay="0.16">
          <button className="ml-button" onClick={() => setScanned(!scanned)} disabled={!example}>
            <Icon name={scanned ? 'refresh' : 'qr-code'} size={20} />
            {scanned ? 'Réinitialiser' : 'Lire l’exemple'}
          </button>
          <Link to={verifyHref} className="ml-more">Vérifier un médicament <Icon name="arrow-right" size={17} /></Link>
        </div>
        <div role="status">
          {scanned && example && <span>
            {example.brand_name} · AMM {example.registration_number} figure au registre national.
            {' '}L’authenticité n’est pas vérifiée.
          </span>}
          {unavailable && !example && <span>Le registre n’est pas joignable pour l’instant. La page de vérification reste accessible.</span>}
        </div>
      </div>
    </div>
  </section>;
}

function TriageSim() {
  const [step, setStep] = useState(0);
  const [symptoms, setSymptoms] = useState([]);
  const [duration, setDuration] = useState('');
  const [lang, setLang] = useState('');

  const urgent = symptoms.some(s => URGENT_SYMPTOMS.includes(s));
  const matchedSpecialty = MATCH_ORDER.find(specialty =>
    symptoms.some(s => SYMPTOMS.find(([name]) => name === s)?.[1] === specialty)) || 'Médecine générale';
  const doctor =
    DEMO_DOCTORS.find(d => d.specialties.includes(matchedSpecialty) && (!lang || d.languages.includes(lang)))
    || DEMO_DOCTORS.find(d => d.specialties.includes(matchedSpecialty))
    || DEMO_DOCTORS[0];

  const toggleSymptom = (name) => setSymptoms(prev =>
    prev.includes(name) ? prev.filter(s => s !== name) : [...prev, name]);
  const reset = () => { setStep(0); setSymptoms([]); setDuration(''); setLang(''); };

  return <section className="ml-sim" id="simulation" tabIndex={-1}>
    <div className="ml-wrap">
      <div className="ml-sim-copy">
        <h2 data-reveal>Racontez vos symptômes.</h2>
        <p className="ml-sim-lead" data-reveal data-reveal-delay="0.08">Essayez le pré-triage du pilote : choisissez ce qui vous préoccupe, et nous vous proposons un médecin de démonstration. Sans caméra, sans compte, sans envoi de données.</p>
        <ol className="ml-sim-steps">
          {STEP_LABELS.map(([label, hint], i) => (
            <li key={label} data-state={i < step ? 'done' : i === step ? 'current' : 'todo'}>
              <span className="ml-sim-stepnum" aria-hidden="true">
                {i < step ? <Icon name="check" size={16} /> : i + 1}
              </span>
              <span><b>{label}</b><small>{hint}</small></span>
            </li>
          ))}
        </ol>
      </div>

      <div className="ml-sim-panel" data-reveal data-reveal-delay="0.1">
        <div className="ml-sim-progress" aria-hidden="true">
          {[0, 1, 2].map(i => <i key={i} data-on={i <= step} />)}
        </div>
        <p className="ml-sim-status" role="status">Étape {step + 1} sur 3 : {STEP_LABELS[step][0]}</p>

        {urgent && (
          <p className="ml-sim-alert" role="alert">
            <Icon name="alert-triangle" size={18} />
            <span>Douleur thoracique ou essoufflement : si vous ou un proche présentez ces signes maintenant, contactez immédiatement les urgences locales. Cette simulation ne remplace pas un avis médical.</span>
          </p>
        )}

        {step === 0 && (
          <div className="ml-sim-step" key="symptoms">
            <h3>Qu’est-ce qui vous préoccupe ?</h3>
            <div className="ml-sim-chips" role="group" aria-label="Symptômes">
              {SYMPTOMS.map(([name]) => (
                <button type="button" key={name} className="ml-sim-chip" aria-pressed={symptoms.includes(name)}
                  onClick={() => toggleSymptom(name)}>{name}</button>
              ))}
            </div>
            <p className="ml-sim-count" role="status">
              {symptoms.length
                ? `${symptoms.length} symptôme${symptoms.length > 1 ? 's' : ''} sélectionné${symptoms.length > 1 ? 's' : ''}`
                : 'Choisissez au moins un symptôme pour continuer.'}
            </p>
            <div className="ml-sim-nav">
              <span />
              <button type="button" className="ml-button" disabled={!symptoms.length} onClick={() => setStep(1)}>
                Continuer <Icon name="arrow-right" size={17} />
              </button>
            </div>
          </div>
        )}

        {step === 1 && (
          <div className="ml-sim-step" key="context">
            <h3>Depuis quand ?</h3>
            <div className="ml-sim-chips" role="group" aria-label="Durée des symptômes">
              {DURATIONS.map(d => (
                <button type="button" key={d} className="ml-sim-chip" aria-pressed={duration === d}
                  onClick={() => setDuration(d)}>{d}</button>
              ))}
            </div>
            <h3 className="ml-sim-sublabel">Votre langue préférée</h3>
            <label className="ml-sim-select">
              <Icon name="languages" size={20} />
              <select value={lang} aria-label="Langue préférée" onChange={e => setLang(e.target.value)}>
                <option value="">Indifférente</option>
                {languages.map(l => <option key={l} value={l}>{l}</option>)}
              </select>
              <Icon name="chevron-down" size={18} />
            </label>
            <div className="ml-sim-nav">
              <button type="button" className="ml-sim-back" onClick={() => setStep(0)}>
                <Icon name="arrow-left" size={16} /> Retour
              </button>
              <button type="button" className="ml-button" onClick={() => setStep(2)}>
                Voir mon médecin <Icon name="arrow-right" size={17} />
              </button>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="ml-sim-step" key="result">
            <h3>Un médecin pour commencer</h3>
            <Link className="ml-sim-doctor" to={'/medecin/' + doctor.slug}>
              <DoctorAvatar gender={doctor.gender} name="" src={doctor.avatar} size={76} />
              <span className="ml-sim-doctor-info">
                <b>{doctor.name}</b>
                <span>{doctor.specialties[0]} · {doctor.city}, {doctor.country}</span>
                <small>{doctor.languages.join(' · ')}</small>
              </span>
              <Icon name="arrow-right" size={24} />
            </Link>
            <ul className="ml-sim-recap">
              {symptoms.map(s => <li key={s}>{s}</li>)}
              <li>{duration || 'Durée non précisée'}</li>
              <li>{lang ? `En ${lang.toLowerCase()}` : 'Langue indifférente'}</li>
            </ul>
            <p className="ml-sim-why">
              Orientation de la simulation : {matchedSpecialty}
              {lang && doctor.languages.includes(lang) ? `, en ${lang.toLowerCase()}` : ''}.
            </p>
            <p className="ml-sim-note">
              <Icon name="shield-check" size={16} />
              <span>Simulation pédagogique : aucun diagnostic n’est posé et aucune donnée n’est envoyée. En consultation réelle, c’est le médecin qui décide.</span>
            </p>
            <div className="ml-sim-nav">
              <button type="button" className="ml-sim-back" onClick={reset}>
                <Icon name="refresh" size={16} /> Recommencer
              </button>
              <Link className="ml-button" to={'/medecin/' + doctor.slug}>
                Voir son profil <Icon name="arrow-right" size={17} />
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  </section>;
}
