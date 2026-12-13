import { useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { Icon } from '../components/ui';
import './Landing.css';
import teleconsultation from '../assets/teleconsultation.webp';
import famille from '../assets/famille.webp';
import clinique from '../assets/clinique.webp';
import consultation from '../assets/consultation.webp';
import soins from '../assets/soins.webp';

gsap.registerPlugin(ScrollTrigger);

const goals = [
  { value: 150, prefix: '', suffix: '', label: 'Médecins vérifiés' },
  { value: 5000, prefix: '', suffix: '+', label: 'Consultations données' },
  { value: 48, prefix: '<', suffix: 'h', label: 'Délai médian avant RDV' },
  { value: 64, prefix: '', suffix: 'kbit/s', label: 'Audio seul, en 3G' },
];

const steps = [
  { title: 'Décrivez votre besoin', desc: 'Un pré-triage guidé, une question à la fois, dans votre langue.', img: clinique },
  { title: 'Rencontrez un médecin', desc: 'Le bon spécialiste, vérifié, qui parle votre langue.', img: consultation },
  { title: 'Repartez rassuré', desc: 'Ordonnance signée et lisible, avec un QR de vérification.', img: soins },
];

const doctors = [
  { initials: 'SB', name: 'Dr. Salma Ben Ali', meta: 'Cardiologie · Tunis' },
  { initials: 'MD', name: 'Dr. Moussa Diallo', meta: 'Pédiatrie · Dakar' },
  { initials: 'AK', name: 'Dr. Aminata Koné', meta: 'Médecine générale · Abidjan' },
];

export default function Landing() {
  const root = useRef(null);
  const nav = useNavigate();

  useEffect(() => {
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let lenis;
    let raf;
    if (!reduced) {
      lenis = new Lenis({ smooth: 1.2 });
      raf = (t) => lenis.raf(t * 1000);
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add(raf);
      gsap.ticker.lagSmoothing(0);
    }

    const ctx = gsap.context(() => {
      gsap.to('.ml-progress .bar', {
        scaleX: 1, ease: 'none',
        scrollTrigger: { trigger: document.body, start: 'top top', end: 'bottom bottom', scrub: 0.3 },
      });

      ScrollTrigger.create({
        start: 'top -80',
        onUpdate: (self) => document.querySelector('.ml-nav')?.classList.toggle('scrolled', self.scroll() > 80),
      });

      if (reduced) return;

      // Hero: kinetic reveal + self-drawing lifeline
      gsap.timeline()
        .from('.ml-hero h1 .line', { yPercent: 120, duration: 1, ease: 'power4.out', stagger: 0.12 })
        .from('.ml-hero .sub', { opacity: 0, y: 24, duration: 0.8 }, '-=0.4')
        .from('.ml-hero .ctas > *', { opacity: 0, y: 20, duration: 0.7, stagger: 0.1 }, '-=0.5')
        .from('.ml-hero .tag', { opacity: 0, y: -12, duration: 0.6 }, '-=0.7')
        .from('.ml-lifeline path', { strokeDasharray: 2400, strokeDashoffset: 2400, duration: 1.8, ease: 'power2.inOut' }, '-=0.6');

      // Hero parallaxes out on scroll
      gsap.to('.ml-hero-inner', {
        yPercent: -34, opacity: 0, ease: 'none',
        scrollTrigger: { trigger: '.ml-hero', start: 'top top', end: 'bottom top', scrub: true },
      });

      // Impact counters
      gsap.utils.toArray('.ml-count').forEach((el) => {
        const target = Number(el.dataset.count);
        gsap.fromTo(el, { textContent: 0 }, {
          textContent: target, duration: 1.6, ease: 'power2.out', snap: { textContent: 1 },
          immediateRender: false,
          scrollTrigger: { trigger: el, start: 'top 85%', once: true },
        });
      });

      // How: draw line + stagger steps
      gsap.fromTo('.ml-draw', { scaleX: 0 }, {
        scaleX: 1, ease: 'none', transformOrigin: 'left center',
        scrollTrigger: { trigger: '.ml-how', start: 'top 75%', end: 'center center', scrub: true },
      });
      gsap.from('.ml-step', {
        y: 46, opacity: 0, stagger: 0.14, duration: 0.7, ease: 'power3.out',
        scrollTrigger: { trigger: '.ml-steps', start: 'top 82%', once: true },
      });

      // Doctors cascade
      gsap.from('.ml-doc', {
        y: 60, opacity: 0, stagger: 0.12, duration: 0.7, ease: 'power3.out',
        scrollTrigger: { trigger: '.ml-docs', start: 'top 82%', once: true },
      });

      // Impact + CTA headings
      gsap.from('.ml-impact h2, .ml-impact .sub', {
        y: 30, opacity: 0, stagger: 0.1, duration: 0.7,
        scrollTrigger: { trigger: '.ml-impact', start: 'top 75%', once: true },
      });
      gsap.from('.ml-cta h2, .ml-cta .btn', {
        y: 40, opacity: 0, stagger: 0.12, duration: 0.8,
        scrollTrigger: { trigger: '.ml-cta', start: 'top 78%', once: true },
      });
    }, root);

    return () => {
      ctx.revert();
      if (lenis) {
        if (raf) gsap.ticker.remove(raf);
        lenis.destroy();
      }
    };
  }, []);

  const submitSearch = (e) => {
    e.preventDefault();
    const q = e.currentTarget.elements.q.value.trim();
    nav(q ? `/medecins?q=${encodeURIComponent(q)}` : '/medecins');
  };

  return (
    <div className="ml motion-landing" ref={root}>
      <a href="#main-content" className="skip-link">Aller au contenu principal</a>
      <div className="ml-progress"><div className="bar" /></div>

      <nav className="ml-nav" role="banner">
        <Link to="/" className="ml-brand">Med'in <em>Africa</em></Link>
        <div className="ml-links" aria-label="Navigation principale">
          <Link to="/medecins">Annuaire</Link>
          <Link to="/verifier-medicament">Vérifier un médicament</Link>
          <Link to="/impact">Impact</Link>
          <Link to="/blog">Blog</Link>
        </div>
        <Link to="/je-suis-medecin" className="ml-nav-cta">Je suis médecin</Link>
      </nav>

      <header className="ml-hero">
        <div className="ml-hero-bg" aria-hidden="true"><img src={teleconsultation} alt="" /></div>
        <div className="ml-cells" aria-hidden="true">
          <span className="cell" style={{ width: 420, height: 420, top: -120, right: -80 }} />
          <span className="cell" style={{ width: 300, height: 300, bottom: 40, left: -60 }} />
        </div>
        <div className="ml-hero-inner">
          <span className="tag"><span className="dot" aria-hidden="true" /> Téléconsultation gratuite — Sénégal &amp; Côte d'Ivoire</span>
          <h1>
            <span className="line">La santé,</span>
            <span className="line">connectée <span className="hl">à vous.</span></span>
          </h1>
          <p className="sub">Des médecins vérifiés qui vous répondent gratuitement. Une IA qui les assiste sans jamais les remplacer. Même avec un téléphone simple et une connexion lente.</p>
          <form className="ctas" onSubmit={submitSearch} role="search" aria-label="Trouver un médecin">
            <div className="search">
              <Icon name="search" size={20} />
              <input name="q" aria-label="Nom, spécialité ou ville" type="search" placeholder="Nom, spécialité ou ville" />
            </div>
            <button className="btn btn-amber" type="submit">Trouver un médecin</button>
            <Link className="btn btn-mint" to="/verifier-medicament">Vérifier un médicament</Link>
          </form>
        </div>
        <svg className="ml-lifeline" viewBox="0 0 1440 160" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0 120 H240 l14 -8 l10 18 l20 -56 l16 46 H520 l16 -12 l10 26 l30 -96 l20 82 H900 l18 -14 l12 30 l32 -108 l22 92 H1280 l20 -10 l12 10 H1440" />
        </svg>
        <div className="scroll-hint" aria-hidden="true"><span>Défiler</span><span className="mouse" /></div>
      </header>

      <main id="main-content">
        <section className="ml-impact" aria-labelledby="impact-title">
          <div className="ml-wrap">
            <div className="ml-impact-head">
              <div className="ml-impact-text">
                <div className="kicker">Impact mesuré</div>
                <h2 id="impact-title">La preuve, écrite en chiffres.</h2>
                <p className="sub">Des objectifs de pilote, mesurés chaque semaine, publiés sans maquillage.</p>
              </div>
              <figure className="ml-impact-media">
                <img src={famille} alt="Une famille réunie, la santé de la communauté au centre du projet." loading="lazy" />
              </figure>
            </div>
            <div className="ml-counters">
              {goals.map((g) => (
                <div className="ml-counter" key={g.label}>
                  <div className="num">{g.prefix}<span className="ml-count" data-count={g.value}>{g.value}</span>{g.suffix}</div>
                  <div className="lbl">{g.label}</div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="ml-how" aria-labelledby="how-title">
          <div className="ml-wrap">
            <h2 id="how-title">Trois gestes, c'est tout.</h2>
            <p className="sub">Conçu pour un téléphone d'entrée de gamme et une connexion instable.</p>
            <div className="ml-draw" aria-hidden="true" />
            <div className="ml-steps">
              {steps.map((s, i) => (
                <div className="ml-step" key={s.title}>
                  <img className="step-img" src={s.img} alt="" loading="lazy" />
                  <div className="n">0{i + 1}</div>
                  <h3>{s.title}</h3>
                  <p>{s.desc}</p>
                </div>
              ))}
            </div>
            <Link to="/comment-ca-marche" className="ml-more">Comment ça marche <Icon name="arrow-right" size={16} /></Link>
          </div>
        </section>

        <section className="ml-doctors" aria-labelledby="doctors-title">
          <div className="ml-wrap">
            <h2 id="doctors-title">Des médecins qui vous ressemblent.</h2>
            <div className="ml-docs">
              {doctors.map((d) => (
                <Link to="/medecins" className="ml-doc" key={d.name}>
                  <div className="top">
                    <span className="avatar">{d.initials}</span>
                    <div><b>{d.name}</b><small>{d.meta}</small></div>
                  </div>
                  <span className="badge">✓ Vérifié</span>
                  <p>Disponible cette semaine. Consultez son profil et prenez rendez-vous.</p>
                </Link>
              ))}
            </div>
            <Link to="/medecins" className="ml-more ml-more-light">Voir tous les médecins <Icon name="arrow-right" size={16} /></Link>
          </div>
        </section>

        <section className="ml-cta" aria-labelledby="cta-title">
          <h2 id="cta-title">Votre santé, <span className="hl">gratuite,</span> pour de vrai.</h2>
          <Link to="/medecins" className="btn btn-amber">Trouver un médecin maintenant</Link>
        </section>
      </main>

      <footer className="ml-foot" role="contentinfo">
        <div className="ml-wrap">
          <Link to="/">Med'in Africa</Link>
          <Link to="/legal/mentions">Mentions légales</Link>
          <Link to="/legal/confidentialite">Confidentialité</Link>
          <Link to="/legal/cgu">CGU</Link>
          <Link to="/impact">Impact</Link>
        </div>
      </footer>
    </div>
  );
}
