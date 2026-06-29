import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Icon } from '../components/ui';
import { api } from '../api';

/* ── Helpers ── */
const NAV_LINKS = [
  { label: 'Fonctionnalités', href: '#features' },
  { label: 'Comment ça marche', href: '#how' },
  { label: 'Tarifs', href: '#pricing' },
  { label: 'Contact', href: '#contact' },
];

const FEATURES = [
  {
    icon: 'users', color: '#5B7FFF', bg: '#EEF2FF',
    title: 'Dossiers patients complets',
    desc: 'Accédez instantanément à toutes les informations cliniques : constantes, historique, ordonnances et documents.',
  },
  {
    icon: 'spark', color: '#7C3AED', bg: '#F5F3FF',
    title: 'Affectation par IA',
    desc: "Notre moteur d'orientation analyse chaque cas et propose le meilleur médecin spécialiste en quelques secondes.",
  },
  {
    icon: 'doc', color: '#0284C7', bg: '#F0F9FF',
    title: 'Documents médicaux',
    desc: 'Générez et imprimez certificats médicaux, arrêts de travail, attestations de soins et ordonnances libres.',
  },
  {
    icon: 'shield', color: '#16A34A', bg: '#F0FDF4',
    title: 'Conformité CNAM',
    desc: 'Intégration avec le référentiel CNAM et les assurances tunisiennes pour une prise en charge fluide.',
  },
  {
    icon: 'chat', color: '#D97706', bg: '#FFFBEB',
    title: 'Messagerie temps réel',
    desc: 'Collaborez avec vos confrères via une messagerie WebSocket sécurisée, liée directement aux dossiers patients.',
  },
  {
    icon: 'lock', color: '#DC2626', bg: '#FEF2F2',
    title: 'Sécurité & confidentialité',
    desc: 'Données chiffrées, authentification JWT, accès strictement contrôlé. Conforme aux exigences du MDCI.',
  },
];

const STEPS = [
  {
    n: '01', color: '#5B7FFF', bg: '#EEF2FF',
    title: 'Créez votre compte',
    desc: "Inscription en 2 minutes. Choisissez votre spécialité, votre cabinet, et commencez votre période d'essai gratuit de 14 jours.",
  },
  {
    n: '02', color: '#7C3AED', bg: '#F5F3FF',
    title: 'Importez vos patients',
    desc: 'Ajoutez vos dossiers patients manuellement ou via import CSV. L\'OCR indexe automatiquement vos documents scannés.',
  },
  {
    n: '03', color: '#16A34A', bg: '#F0FDF4',
    title: 'Travaillez efficacement',
    desc: 'Prescrivez, référez, collaborez et suivez chaque cas depuis un tableau de bord clair. Gagnez 2h par jour.',
  },
];

const TESTIMONIALS = [
  {
    name: 'Dr. Leila Mansour', spec: 'Cardiologue · Clinique Internationale, Tunis',
    initials: 'LM', color: '#5B7FFF',
    text: "CareLink a transformé mon cabinet. L'affectation par IA m'économise un temps précieux et mes patients sont mieux orientés. Je ne pourrais plus travailler sans.",
    rating: 5,
  },
  {
    name: 'Dr. Karim Jelassi', spec: 'Neurologue · CHU Sfax',
    initials: 'KJ', color: '#7C3AED',
    text: 'La messagerie intégrée et le dossier patient unifié ont révolutionné notre façon de travailler en équipe. Les documents médicaux se génèrent en un clic.',
    rating: 5,
  },
  {
    name: 'Dr. Ines Chaabi', spec: 'Médecin généraliste · Cabinet privé, Sousse',
    initials: 'IC', color: '#16A34A',
    text: "Enfin une solution pensée pour les médecins tunisiens. L'intégration CNAM est un vrai gain de temps, et les tarifs sont très raisonnables par rapport aux solutions étrangères.",
    rating: 5,
  },
];

const STATS = [
  { val: '2 400+', label: 'Médecins actifs', icon: 'users',    color: '#5B7FFF' },
  { val: '180 k',  label: 'Patients suivis', icon: 'card',     color: '#16A34A' },
  { val: '98 %',   label: 'Satisfaction',    icon: 'star',     color: '#D97706' },
  { val: '14 j',   label: 'Essai gratuit',   icon: 'calendar', color: '#7C3AED' },
];

export default function Landing() {
  const nav = useNavigate();
  const [plans, setPlans]   = useState([]);
  const [billing, setBilling] = useState('monthly');
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    api.plans().catch(() => {});
    // static fallback plans
    setPlans([
      {
        slug: 'starter', name: 'Starter',
        price_monthly: 29, price_yearly: 290,
        features: ['50 patients maximum', '5 modèles d\'ordonnance', 'Dossier médical numérique', 'Documents médicaux de base', 'Support par email'],
      },
      {
        slug: 'pro', name: 'Pro',
        price_monthly: 69, price_yearly: 690,
        features: ['Patients illimités', 'Modèles illimités', 'Affectation IA prioritaire', 'OCR automatique', 'Messagerie temps réel', 'Certificats & arrêts de travail', 'Support prioritaire'],
      },
      {
        slug: 'enterprise', name: 'Entreprise',
        price_monthly: 149, price_yearly: 1490,
        features: ['Tout Pro inclus', 'Multi-médecins (20 sièges)', 'Tableau de bord admin', 'Statistiques avancées', 'Intégration CNAM / assurances', 'API & webhooks', 'SLA 99.9%'],
      },
    ]);
  }, []);

  const savings = (p) => Math.round((p.price_monthly * 12 - p.price_yearly) / (p.price_monthly * 12) * 100);

  return (
    <div className="lp">
      {/* ── Navbar ── */}
      <header className="lp-nav">
        <div className="lp-nav-inner">
          <div className="lp-logo" onClick={() => window.scrollTo(0, 0)} style={{ cursor: 'pointer' }}>
            <div className="lp-logo-icon">+</div>
            <span className="lp-logo-text">CareLink</span>
          </div>

          <nav className="lp-links">
            {NAV_LINKS.map((l) => (
              <a key={l.href} href={l.href} className="lp-link">{l.label}</a>
            ))}
          </nav>

          <div className="lp-nav-ctas">
            <button className="lp-btn-ghost" onClick={() => nav('/login')}>Connexion</button>
            <button className="lp-btn-primary" onClick={() => nav('/login')}>Commencer gratuitement</button>
          </div>

          <button className="lp-hamburger" onClick={() => setMobileOpen((v) => !v)}>
            <span /><span /><span />
          </button>
        </div>

        {mobileOpen && (
          <div className="lp-mobile-menu">
            {NAV_LINKS.map((l) => (
              <a key={l.href} href={l.href} onClick={() => setMobileOpen(false)}>{l.label}</a>
            ))}
            <button className="lp-btn-primary" style={{ marginTop: 8 }} onClick={() => nav('/login')}>
              Commencer gratuitement
            </button>
          </div>
        )}
      </header>

      {/* ── Hero ── */}
      <section className="lp-hero">
        <div className="lp-hero-bg">
          <div className="lp-hero-blob lp-blob-1" />
          <div className="lp-hero-blob lp-blob-2" />
          <div className="lp-dots" />
        </div>
        <div className="lp-container lp-hero-inner">
          <div className="lp-badge">
            <Icon name="spark" size={13} />
            Propulsé par l'intelligence artificielle
          </div>
          <h1 className="lp-h1">
            La plateforme médicale<br />
            <span className="lp-h1-accent">intelligente</span> pour les<br />
            médecins tunisiens
          </h1>
          <p className="lp-hero-sub">
            Gérez vos patients, automatisez vos prescriptions, orientez vos cas par IA
            et collaborez avec vos confrères — tout en un, conforme CNAM.
          </p>
          <div className="lp-hero-ctas">
            <button className="lp-btn-primary lp-btn-lg" onClick={() => nav('/login')}>
              Essai gratuit 14 jours
              <Icon name="arrow-up" size={16} style={{ transform: 'rotate(90deg)' }} />
            </button>
            <a href="#how" className="lp-btn-ghost lp-btn-lg">
              Voir comment ça marche
            </a>
          </div>
          <div className="lp-hero-trust">
            <span>✓ Sans carte bancaire</span>
            <span>✓ Installation en 2 min</span>
            <span>✓ Données hébergées en Tunisie</span>
          </div>

          {/* App preview mockup */}
          <div className="lp-mockup">
            <div className="lp-mockup-bar">
              <span /><span /><span />
              <div className="lp-mockup-url">app.carelink.tn</div>
            </div>
            <div className="lp-mockup-body">
              <div className="lp-mock-side">
                <div className="lp-mock-logo">CareLink</div>
                {['Mes patients', 'Affectation IA', 'Documents', 'Messagerie'].map((item, i) => (
                  <div key={i} className={`lp-mock-nav ${i === 0 ? 'active' : ''}`}>{item}</div>
                ))}
              </div>
              <div className="lp-mock-main">
                <div className="lp-mock-header">
                  <div>
                    <div className="lp-mock-title">Mes patients</div>
                    <div className="lp-mock-sub">10 dossiers actifs</div>
                  </div>
                  <div className="lp-mock-search" />
                  <div className="lp-mock-btn">+ Patient</div>
                </div>
                <div className="lp-mock-kpis">
                  {['24', '8', '97%', '3'].map((v, i) => (
                    <div key={i} className="lp-mock-kpi">
                      <div className="lp-mock-kpi-v">{v}</div>
                      <div className="lp-mock-kpi-l">{['Actifs', 'Examens', 'IA', 'Msgs'][i]}</div>
                    </div>
                  ))}
                </div>
                <div className="lp-mock-rows">
                  {[
                    ['FB', '#5B7FFF', 'Fatma Belhadj', 'HTA · Cardio', 'Actif'],
                    ['YM', '#7C3AED', 'Youssef Mansour', 'Migraines', 'Examen'],
                    ['HK', '#16A34A', 'Hela Khelifi', 'Diabète T2', 'Stable'],
                    ['MB', '#D97706', 'Mohamed Ben Ali', 'Insuf. cardiaque', 'Actif'],
                  ].map(([init, color, name, cond, status]) => (
                    <div key={name} className="lp-mock-row">
                      <div className="lp-mock-av" style={{ background: color }}>{init}</div>
                      <div className="lp-mock-info">
                        <div className="lp-mock-name">{name}</div>
                        <div className="lp-mock-cond">{cond}</div>
                      </div>
                      <div className={`lp-mock-chip ${status === 'Stable' ? 'green' : status === 'Examen' ? 'amber' : 'blue'}`}>{status}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Stats bar ── */}
      <section className="lp-stats">
        <div className="lp-container lp-stats-grid">
          {STATS.map((s) => (
            <div key={s.label} className="lp-stat">
              <div className="lp-stat-ico" style={{ background: s.color + '20', color: s.color }}>
                <Icon name={s.icon} size={20} />
              </div>
              <div className="lp-stat-val">{s.val}</div>
              <div className="lp-stat-lbl">{s.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* ── Features ── */}
      <section className="lp-section" id="features">
        <div className="lp-container">
          <div className="lp-section-hd">
            <div className="lp-section-badge">Fonctionnalités</div>
            <h2 className="lp-h2">Tout ce dont un médecin a besoin</h2>
            <p className="lp-section-sub">
              Une suite complète pensée pour la pratique médicale tunisienne,
              de la consultation jusqu'à la facturation.
            </p>
          </div>
          <div className="lp-features-grid">
            {FEATURES.map((f) => (
              <div key={f.title} className="lp-feat-card">
                <div className="lp-feat-ico" style={{ background: f.bg, color: f.color }}>
                  <Icon name={f.icon} size={22} />
                </div>
                <h3 className="lp-feat-title">{f.title}</h3>
                <p className="lp-feat-desc">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── How it works ── */}
      <section className="lp-section lp-how-bg" id="how">
        <div className="lp-container">
          <div className="lp-section-hd">
            <div className="lp-section-badge">Comment ça marche</div>
            <h2 className="lp-h2">Opérationnel en moins de 5 minutes</h2>
            <p className="lp-section-sub">
              Pas de serveur à configurer, pas de formation requise. Connectez-vous et commencez.
            </p>
          </div>
          <div className="lp-steps">
            {STEPS.map((s, i) => (
              <div key={s.n} className="lp-step">
                <div className="lp-step-num" style={{ background: s.bg, color: s.color }}>{s.n}</div>
                {i < STEPS.length - 1 && <div className="lp-step-line" />}
                <h3 className="lp-step-title">{s.title}</h3>
                <p className="lp-step-desc">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Pricing ── */}
      <section className="lp-section" id="pricing">
        <div className="lp-container">
          <div className="lp-section-hd">
            <div className="lp-section-badge">Tarification</div>
            <h2 className="lp-h2">Des prix adaptés à chaque cabinet</h2>
            <p className="lp-section-sub">
              Essai gratuit 14 jours · Pas de frais cachés · Paiement par Konnect, D17 ou Orange Money
            </p>
          </div>

          {/* Billing toggle */}
          <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 40 }}>
            <div className="lp-billing-toggle">
              {['monthly', 'yearly'].map((b) => (
                <button
                  key={b}
                  onClick={() => setBilling(b)}
                  className={`lp-billing-btn ${billing === b ? 'active' : ''}`}
                >
                  {b === 'monthly' ? 'Mensuel' : 'Annuel'}
                  {b === 'yearly' && (
                    <span className="lp-save-badge">Économisez 2 mois</span>
                  )}
                </button>
              ))}
            </div>
          </div>

          <div className="lp-plans">
            {plans.map((p) => {
              const featured = p.slug === 'pro';
              const price = billing === 'yearly' ? Math.round(p.price_yearly / 12) : p.price_monthly;
              return (
                <div key={p.slug} className={`lp-plan ${featured ? 'featured' : ''}`}>
                  {featured && <div className="lp-plan-badge">⭐ Recommandé</div>}
                  <div className="lp-plan-name">{p.name}</div>
                  <div className="lp-plan-price">
                    <span className="lp-plan-amount">{price}</span>
                    <span className="lp-plan-cur"> TND/mois</span>
                  </div>
                  {billing === 'yearly' && (
                    <div className="lp-plan-annual">
                      {p.price_yearly} TND/an · Économisez {savings(p)} %
                    </div>
                  )}
                  <ul className="lp-plan-features">
                    {p.features.map((f, i) => (
                      <li key={i}>
                        <Icon name="check" size={13} style={{ color: featured ? '#5B7FFF' : '#16A34A', flexShrink: 0 }} />
                        {f}
                      </li>
                    ))}
                  </ul>
                  <button
                    className={featured ? 'lp-btn-primary' : 'lp-btn-outline'}
                    style={{ width: '100%' }}
                    onClick={() => nav('/login')}
                  >
                    {p.slug === 'enterprise' ? 'Nous contacter' : 'Commencer l\'essai'}
                  </button>
                </div>
              );
            })}
          </div>

          {/* Payment methods */}
          <div className="lp-payment-methods">
            <p className="lp-pm-label">Modes de paiement acceptés en Tunisie</p>
            <div className="lp-pm-list">
              {[
                { emoji: '💳', name: 'Konnect', sub: 'Visa · Mastercard · CIB' },
                { emoji: '📱', name: 'D17 / Flooss', sub: 'Portefeuille mobile' },
                { emoji: '🟠', name: 'Orange Money', sub: 'Mobile Orange TN' },
                { emoji: '🏦', name: 'Virement', sub: 'Banques tunisiennes' },
              ].map((m) => (
                <div key={m.name} className="lp-pm-card">
                  <span className="lp-pm-emoji">{m.emoji}</span>
                  <div>
                    <div className="lp-pm-name">{m.name}</div>
                    <div className="lp-pm-sub">{m.sub}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ── Testimonials ── */}
      <section className="lp-section lp-testi-bg">
        <div className="lp-container">
          <div className="lp-section-hd">
            <div className="lp-section-badge">Témoignages</div>
            <h2 className="lp-h2">Ils font confiance à CareLink</h2>
          </div>
          <div className="lp-testi-grid">
            {TESTIMONIALS.map((t) => (
              <div key={t.name} className="lp-testi-card">
                <div className="lp-testi-stars">
                  {'★'.repeat(t.rating)}
                </div>
                <p className="lp-testi-text">"{t.text}"</p>
                <div className="lp-testi-author">
                  <div className="lp-testi-av" style={{ background: t.color }}>{t.initials}</div>
                  <div>
                    <div className="lp-testi-name">{t.name}</div>
                    <div className="lp-testi-spec">{t.spec}</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA Banner ── */}
      <section className="lp-cta-section">
        <div className="lp-container lp-cta-inner">
          <div className="lp-cta-blob" />
          <h2 className="lp-cta-title">Prêt à moderniser votre cabinet ?</h2>
          <p className="lp-cta-sub">
            Rejoignez 2 400+ médecins tunisiens qui font confiance à CareLink.<br />
            14 jours gratuits, sans engagement, sans carte bancaire.
          </p>
          <div className="lp-cta-btns">
            <button className="lp-btn-white lp-btn-lg" onClick={() => nav('/login')}>
              Commencer gratuitement
              <Icon name="arrow-up" size={16} style={{ transform: 'rotate(90deg)' }} />
            </button>
            <a href="#contact" className="lp-btn-ghost-white lp-btn-lg">
              <Icon name="phone" size={15} />
              Parler à un expert
            </a>
          </div>
        </div>
      </section>

      {/* ── Contact ── */}
      <section className="lp-section" id="contact" style={{ paddingBottom: 60 }}>
        <div className="lp-container">
          <div className="lp-section-hd">
            <div className="lp-section-badge">Contact</div>
            <h2 className="lp-h2">Une question ? On vous répond.</h2>
            <p className="lp-section-sub">Notre équipe est disponible du lundi au vendredi, 8h–18h.</p>
          </div>
          <div className="lp-contact-grid">
            <div className="lp-contact-info">
              {[
                { icon: 'phone',  label: 'Téléphone',  val: '+216 71 234 567' },
                { icon: 'chat',   label: 'Email',       val: 'contact@carelink.tn' },
                { icon: 'globe',  label: 'Site web',    val: 'www.carelink.tn' },
                { icon: 'shield', label: 'Adresse',     val: '12 Av. Mohamed V, Tunis 1001' },
              ].map((c) => (
                <div key={c.label} className="lp-contact-row">
                  <div className="lp-contact-ico">
                    <Icon name={c.icon} size={16} />
                  </div>
                  <div>
                    <div className="lp-contact-lbl">{c.label}</div>
                    <div className="lp-contact-val">{c.val}</div>
                  </div>
                </div>
              ))}
            </div>
            <form className="lp-contact-form" onSubmit={(e) => { e.preventDefault(); alert('Message envoyé ! Nous vous répondrons sous 24h.'); }}>
              <div className="lp-cf-row">
                <div className="field"><label>Nom complet</label><input placeholder="Dr. Votre Nom" required /></div>
                <div className="field"><label>Email</label><input type="email" placeholder="vous@exemple.tn" required /></div>
              </div>
              <div className="field"><label>Sujet</label><input placeholder="Question sur le plan Pro…" /></div>
              <div className="field"><label>Message</label><textarea rows={4} placeholder="Décrivez votre besoin…" /></div>
              <button type="submit" className="lp-btn-primary" style={{ width: '100%' }}>
                <Icon name="send" size={15} />
                Envoyer le message
              </button>
            </form>
          </div>
        </div>
      </section>

      {/* ── Footer ── */}
      <footer className="lp-footer">
        <div className="lp-container lp-footer-inner">
          <div className="lp-footer-brand">
            <div className="lp-logo">
              <div className="lp-logo-icon">+</div>
              <span className="lp-logo-text">CareLink</span>
            </div>
            <p className="lp-footer-desc">
              La plateforme médicale intelligente, conçue pour les professionnels de santé tunisiens.
            </p>
            <div className="lp-footer-socials">
              {['Facebook', 'LinkedIn', 'Twitter'].map((s) => (
                <a key={s} href="#" className="lp-social">{s[0]}</a>
              ))}
            </div>
          </div>
          <div className="lp-footer-links">
            <div className="lp-footer-col">
              <div className="lp-footer-col-title">Produit</div>
              {['Fonctionnalités', 'Tarification', 'Sécurité', 'Mises à jour'].map((l) => (
                <a key={l} href="#" className="lp-footer-link">{l}</a>
              ))}
            </div>
            <div className="lp-footer-col">
              <div className="lp-footer-col-title">Ressources</div>
              {['Documentation', 'API', 'Tutoriels vidéo', 'Blog'].map((l) => (
                <a key={l} href="#" className="lp-footer-link">{l}</a>
              ))}
            </div>
            <div className="lp-footer-col">
              <div className="lp-footer-col-title">Légal</div>
              {['Conditions d\'utilisation', 'Politique de confidentialité', 'Conformité MDCI', 'Mentions légales'].map((l) => (
                <a key={l} href="#" className="lp-footer-link">{l}</a>
              ))}
            </div>
          </div>
        </div>
        <div className="lp-footer-bottom">
          <div className="lp-container">
            <span>© 2026 CareLink Santé SARL · Tous droits réservés · Tunis, Tunisie</span>
            <span>Hébergé en Tunisie 🇹🇳 · Conforme BCT</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
