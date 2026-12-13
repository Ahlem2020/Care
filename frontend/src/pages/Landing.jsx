import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { PublicHeader, PublicFooter } from '../components/PublicChrome';
import { Icon } from '../components/ui';
import doctorArt from '../assets/teleconsultation.webp';
import careArt from '../assets/soins.webp';
import './Landing.css';

const specialties = ['Médecine générale', 'Pédiatrie', 'Cardiologie', 'Dermatologie', 'Gynécologie', 'Neurologie'];

const services = [
  { path: '/medecins', title: 'Trouver un médecin', detail: 'Cherchez par spécialité, par pays ou dans la langue que vous préférez.', action: 'Voir les médecins' },
  { path: '/verifier-medicament', title: 'Vérifier un médicament', detail: 'Découvrez comment vérifier le code sur votre boîte de médicaments.', action: 'Découvrir la vérification' },
  { path: '/je-suis-medecin', title: 'Devenir bénévole', detail: 'Vous êtes médecin ? Proposez des consultations selon vos disponibilités.', action: 'Rejoindre le réseau' },
];

const steps = [
  { title: 'Choisissez votre médecin', desc: 'Consultez les profils et trouvez un médecin qui parle votre langue.', screen: 'Annuaire' },
  { title: 'Prenez rendez-vous', desc: 'Choisissez un créneau à votre heure locale. Un SMS vous rappellera la date de votre consultation.', screen: 'Rendez-vous' },
  { title: 'Échangez à distance', desc: 'Parlez en vidéo, passez en audio ou poursuivez par message selon votre connexion.', screen: 'Consultation' },
  { title: 'Retrouvez votre suivi', desc: 'Relisez votre compte rendu et retrouvez votre ordonnance si le médecin vous en a délivré une.', screen: 'Mon dossier' },
];

const goals = [
  ['150', 'Médecins vérifiés'],
  ['5 000', 'Consultations'],
  ['2', 'Pays pilotes'],
  ['< 48 h', 'Délai médian visé'],
];

function Illustration({ index }) {
  return (
    <span className="care-print" aria-hidden="true">
      <img src={careArt} alt="" loading="lazy" style={{ objectPosition: `${index * 50}% center` }} />
    </span>
  );
}

function ConsultationPreview({ index }) {
  return (
    <div className="journey-device" aria-hidden="true">
      <div className="device-screen" key={index}>
        <strong>{steps[index].screen}</strong>
        {index === 0 && <>
          <span className="preview-search"><Icon name="search" size={17} />Pédiatrie · Dakar</span>
          <Illustration index={2} />
          <b>Dr Moussa Diallo</b>
          <small>Français · Wolof</small>
        </>}
        {index === 1 && <>
          <div className="preview-day"><Icon name="calendar" size={36} />Mardi</div>
          <b>10 h 00</b>
          <small>Heure de Dakar</small>
          <span className="preview-status"><Icon name="check" size={16} /> Créneau choisi</span>
        </>}
        {index === 2 && <>
          <Illustration index={2} />
          <b>Dr Moussa Diallo</b>
          <div className="preview-wave">{[9,20,12,31,23,10,26,14,8].map((height, i) =>
            <i key={i} style={{ height, animationDelay: `-${i * .21}s` }} />)}</div>
          <span className="preview-call"><Icon name="mic" /><Icon name="phone" /><Icon name="video" /></span>
        </>}
        {index === 3 && <>
          <div className="preview-paper">
            <Icon name="file-text" size={36} />
            <b>Compte rendu</b>
            <small>Pédiatrie</small>
            <i /><i /><i />
          </div>
          <span className="preview-status"><Icon name="check" size={16} /> Document reçu</span>
        </>}
      </div>
      <div className="device-track">
        {steps.map((item, i) => <span key={item.title} className={i <= index ? 'filled' : ''} />)}
      </div>
    </div>
  );
}

const wideWalkthrough = '(min-width: 801px) and (min-height: 620px)';

function PatientJourney() {
  const [active, setActive] = useState(0);
  const list = useRef(null);
  useEffect(() => {
    const desktop = matchMedia(wideWalkthrough);
    const items = [...list.current.children];
    let frame;
    const readStep = () => {
      frame = null;
      if (desktop.matches) {
        const remaining = list.current.scrollHeight - list.current.clientHeight - list.current.scrollTop;
        if (remaining <= 2) {
          setActive(items.length - 1);
          return;
        }
        const bounds = list.current.getBoundingClientRect();
        const line = bounds.top + list.current.clientHeight * .42;
        const passed = items.filter(item => item.getBoundingClientRect().top <= line);
        setActive(Math.max(0, passed.length - 1));
        return;
      }

      const bounds = list.current.getBoundingClientRect();
      const center = bounds.left + bounds.width / 2;
      const nearest = items.reduce((best, item, index) => {
        const itemBounds = item.getBoundingClientRect();
        const distance = Math.abs(itemBounds.left + itemBounds.width / 2 - center);
        return distance < best.distance ? { index, distance } : best;
      }, { index: 0, distance: Infinity });
      setActive(nearest.index);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(readStep);
    };
    readStep();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    list.current.addEventListener('scroll', schedule, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      list.current?.removeEventListener('scroll', schedule);
    };
  }, []);

  const select = index => {
    setActive(index);
    const desktop = matchMedia(wideWalkthrough).matches;
    const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
    list.current.children[index].scrollIntoView({
      block: desktop ? 'center' : 'nearest',
      inline: desktop ? 'nearest' : 'center',
      behavior: desktop || reduceMotion ? 'instant' : 'smooth',
    });
  };

  return (
    <section className="home-journey" aria-labelledby="journey-title">
      <div className="home-width">
        <h2 id="journey-title" data-reveal>Votre consultation, étape par étape</h2>
        <div className="journey-layout">
          <div className="journey-stage">
            <ConsultationPreview index={active} />
            <p>Aperçu du parcours prévu pour le pilote</p>
          </div>
          <div className="journey-step-column">
            <div className="journey-progress-meta">
              <span>Étape <strong>{String(active + 1).padStart(2, '0')}</strong></span>
              <span>{String(steps.length).padStart(2, '0')} au total</span>
            </div>
            <div className="journey-progress" role="progressbar" aria-label="Progression des étapes"
              aria-valuemin={1} aria-valuemax={steps.length} aria-valuenow={active + 1}
              aria-valuetext={`Étape ${active + 1} sur ${steps.length}`}>
              <span style={{ transform: `scaleX(${(active + 1) / steps.length})` }} />
            </div>
            <div className="step-picker" role="group" aria-label="Étapes de la consultation">
              {steps.map((step, index) => (
                <button key={step.title} type="button" aria-label={step.title}
                  aria-pressed={index === active} onClick={() => select(index)}>{index + 1}</button>
              ))}
            </div>
            <ol ref={list} tabIndex={0} aria-label="Étapes de la consultation">
              {steps.map((step, index) => (
                <li key={step.title} className={active === index ? 'reading' : ''} data-reveal>
                  <h3>
                    <button type="button" aria-pressed={index === active} onClick={() => select(index)}>
                      <span>{index + 1}</span>{step.title}
                    </button>
                    <span className="step-name">{step.title}</span>
                  </h3>
                  <p>{step.desc}</p>
                </li>
              ))}
            </ol>
          </div>
        </div>
        <Link className="campaign-button" to="/comment-ca-marche">Comment ça marche <Icon name="arrow-right" size={18} /></Link>
      </div>
    </section>
  );
}

export default function Landing() {
  const pageRef = useRef(null);
  const nav = useNavigate();

  useEffect(() => {
    if (!window.IntersectionObserver || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add('home-entered');
        observer.unobserve(entry.target);
      }
    }, { threshold: .08 });
    const targets = pageRef.current.querySelectorAll('[data-reveal], .lp-footer-brand, .lp-footer-col');
    targets.forEach(item => observer.observe(item));
    return () => observer.disconnect();
  }, []);

  const submitSearch = event => {
    event.preventDefault();
    const query = event.currentTarget.elements.q.value.trim();
    nav(query ? `/medecins?q=${encodeURIComponent(query)}` : '/medecins');
  };

  return (
    <div className="lp public-home landing-story" ref={pageRef}>
      <PublicHeader />
      <main id="main-content">
        <section className="home-cover" aria-labelledby="hero-title">
          <div className="cover-art">
            <img src={doctorArt} width="1664" height="665" alt="Une médecin en blouse blanche, stéthoscope au cou, en consultation vidéo." fetchPriority="high" />
            <span className="phone-signal" aria-hidden="true"><i /><i /><i /></span>
          </div>
          <div className="home-cover-content home-width">
            <h1 id="hero-title">
              <span>Un médecin,</span>{' '}
              <span>où que vous</span>{' '}
              <span>soyez.<svg viewBox="0 0 180 70" aria-hidden="true">
                <path pathLength="1" d="M4 41 Q23 36 44 39 L55 27 65 52 84 6 96 64 109 30 118 39 Q138 36 175 39" />
              </svg></span>
            </h1>
            <p>Consultez gratuitement un médecin en ligne, partout en Afrique francophone.</p>
            <form className="home-search" onSubmit={submitSearch} role="search" aria-label="Trouver un médecin">
              <Icon name="search" size={22} />
              <input name="q" aria-label="Nom, spécialité ou ville" type="search" placeholder="Nom, spécialité ou ville" />
              <button className="campaign-button" type="submit">Trouver un médecin <Icon name="arrow-right" size={18} /></button>
            </form>
          </div>
        </section>

        <nav className="specialty-band" aria-label="Rechercher par spécialité">
          {specialties.map(item => <Link key={item} to={`/medecins?q=${encodeURIComponent(item)}`}>{item}</Link>)}
        </nav>

        <section className="home-services home-width" aria-label="Nos services">
          {services.map((service, index) => (
            <Link key={service.path} to={service.path} className="home-service" data-reveal>
              <Illustration index={index} />
              <h2>{service.title}</h2>
              <p>{service.detail}</p>
              <span className="service-action">{service.action}<Icon name="arrow-right" size={18} /></span>
            </Link>
          ))}
        </section>

        <PatientJourney />

        <section className="home-pilot" aria-labelledby="pilot-title">
          <div className="home-width">
            <div className="pilot-heading" data-reveal>
              <h2 id="pilot-title">Nos objectifs pour le pilote</h2>
              <Link to="/impact">Septembre 2027 <Icon name="arrow-right" size={18} /></Link>
            </div>
            <dl>{goals.map(([value, label]) => (
              <div data-reveal key={label}><dt>{label}</dt><dd><span>{value}</span></dd></div>
            ))}</dl>
          </div>
        </section>
      </main>
      <PublicFooter />
    </div>
  );
}
