import { Link } from 'react-router-dom';
import { Icon, Card, CardBody, CardHeader, SectionHeader, Button } from '../components/ui';

const INSTITUTIONAL_PARTNERS = [
  {
    name: 'Ministère de la Santé — Sénégal',
    type: 'institutional',
    role: 'Pays pilote — Autorisation télémédecine, hébergement données, vérificateurs pays',
    logo: '🇸🇳',
    since: '2026',
  },
  {
    name: 'Ministère de la Santé — Côte d\'Ivoire',
    type: 'institutional',
    role: 'Pays pilote — Autorisation télémédecine, hébergement données, vérificateurs pays',
    logo: '🇨🇮',
    since: '2026',
  },
  {
    name: 'Ordre National des Médecins — Sénégal',
    type: 'institutional',
    role: 'Vérification des médecins, registre national, charte déontologique',
    logo: '⚕️',
    since: '2026',
  },
  {
    name: 'Ordre National des Médecins — Côte d\'Ivoire',
    type: 'institutional',
    role: 'Vérification des médecins, registre national, charte déontologique',
    logo: '⚕️',
    since: '2026',
  },
  {
    name: 'OMS — Bureau Régional Afrique',
    type: 'institutional',
    role: 'Guides cliniques (RAG), alertes médicaments, évaluation IA, normes FHIR',
    logo: '🌍',
    since: '2026',
  },
];

const TECHNICAL_PARTNERS = [
  {
    name: 'Google Research (MedGemma 2)',
    type: 'technical',
    role: 'Modèle IA médical open source (26B MoE / E4B). Inférence vLLM/Ollama. Conditions Google validées par juriste.',
    logo: '🧠',
    since: '2026',
  },
  {
    name: 'mPedigree / Sproxil / PharmaSecure',
    type: 'technical',
    role: 'APIs d\'authentification médicaments (codes à gratter, DataMatrix). Couverture multi-pays.',
    logo: '💊',
    since: '2026',
  },
  {
    name: 'Jitsi Meet (auto-hébergé)',
    type: 'technical',
    role: 'Visioconférence chiffrée (DTLS-SRTP). Serveur coturn pour NAT traversal. Aucun enregistrement par défaut.',
    logo: '📹',
    since: '2026',
  },
  {
    name: 'OpenStreetMap + tuiles hors ligne',
    type: 'technical',
    role: 'Cartographie centres de santé/pharmacies. Export MBTiles pour mode hors ligne complet.',
    logo: '🗺️',
    since: '2026',
  },
  {
    name: 'Brevo (ex-Sendinblue)',
    type: 'technical',
    role: 'Email transactionnel (reçus dons, notifications, reçus fiscaux). Hébergement UE.',
    logo: '📧',
    since: '2026',
  },
  {
    name: 'DHIS2',
    type: 'technical',
    role: 'Export statistiques sanitaires agrégées/anonymisées vers systèmes nationaux (optionnel).',
    logo: '📊',
    since: '2027',
  },
];

const FINANCIAL_PARTNERS = [
  {
    name: 'Fondation Bill & Melinda Gates',
    type: 'financial',
    role: 'Subvention pilote (IA santé, télémédecine Afrique). Montant : $2.5M sur 3 ans.',
    logo: '💰',
    since: '2026',
  },
  {
    name: 'Agence Française de Développement (AFD)',
    type: 'financial',
    role: 'Financement infrastructure cloud pays pilotes, formation vérificateurs. Montant : €1.8M.',
    logo: '🇫🇷',
    since: '2026',
  },
  {
    name: 'Fonds Mondial',
    type: 'financial',
    role: 'Appui santé numérique (paludisme, VIH, TB). Intégration données DHIS2. Montant : $1.2M.',
    logo: '🌐',
    since: '2027',
  },
  {
    name: 'Donateurs individuels',
    type: 'financial',
    role: 'Dons récurrents et ponctuels via plateforme. 100% transparents. Reçus fiscaux automatiques (France).',
    logo: '❤️',
    since: '2026',
  },
];

const ACADEMIC_PARTNERS = [
  {
    name: 'UCAD — Université Cheikh Anta Diop (Dakar)',
    type: 'academic',
    role: 'Évaluation clinique IA (300 cas), formation vérificateurs, recherche santé numérique.',
    logo: '🎓',
    since: '2026',
  },
  {
    name: 'Université Félix Houphouët-Boigny (Abidjan)',
    type: 'academic',
    role: 'Évaluation clinique IA, recherche télémédecine, formation continue médecins.',
    logo: '🎓',
    since: '2026',
  },
  {
    name: 'Faculté de Médecine de Tunis',
    type: 'academic',
    role: 'Expertise cardiologie, relecture guides cliniques, formation télé-expertise.',
    logo: '🎓',
    since: '2027',
  },
];

const OPEN_SOURCE = [
  {
    name: 'React / Vite / Tailwind CSS',
    type: 'oss',
    role: 'Frontend PWA. Licences MIT.',
  },
  {
    name: 'FastAPI / SQLAlchemy / PostgreSQL',
    type: 'oss',
    role: 'Backend API. Licences MIT/BSD.',
  },
  {
    name: 'pgvector',
    type: 'oss',
    role: 'Recherche vectorielle guides cliniques (RAG). Licence PostgreSQL.',
  },
  {
    name: 'MedGemma 2 (Google)',
    type: 'oss',
    role: 'Modèle IA médical. Licence Google (usage recherche/commercial avec conditions).',
  },
  {
    name: 'Jitsi Meet / coturn',
    type: 'oss',
    role: 'Visio open source. Licences Apache 2.0 / BSD.',
  },
];

export default function Partners() {
  return (
    <div className="partners">
      <a href="#main-content" className="skip-link">Aller au contenu principal</a>

      <header className="page-header no-print">
        <div className="container">
          <Link to="/" className="back-link">
            <Icon name="chevron-left" size={20} />
            Accueil
          </Link>
          <h1>Nos partenaires</h1>
          <p className="page-subtitle">
            Une alliance institutionnelle, technique, académique et financière pour une santé accessible en Afrique.
            Tous les partenariats sont formalisés par convention écrite.
          </p>
        </div>
      </header>

      <main id="main-content" className="container">
        {/* Institutional */}
        <section aria-labelledby="institutional-title">
          <SectionHeader id="institutional-title" title="Partenaires institutionnels" subtitle="Ministères, Ordres, organisations internationales — cadres légaux et régulateurs" />
          <div className="partners-grid">
            {INSTITUTIONAL_PARTNERS.map((partner) => (
              <article key={partner.name} className="card partner-card institutional">
                <CardBody>
                  <div className="partner-header">
                    <span className="partner-logo" aria-hidden="true">{partner.logo}</span>
                    <div>
                      <h3>{partner.name}</h3>
                      <span className="partner-since">Partenaire depuis {partner.since}</span>
                    </div>
                  </div>
                  <p className="partner-role">{partner.role}</p>
                  <span className="partner-type institutional">Institutionnel</span>
                </CardBody>
              </article>
            ))}
          </div>
        </section>

        {/* Technical */}
        <section aria-labelledby="technical-title" style={{ marginTop: 'var(--spacing-12)' }}>
          <SectionHeader id="technical-title" title="Partenaires techniques" subtitle="Infrastructure, IA, authentification médicaments, visio, cartographie" />
          <div className="partners-grid">
            {TECHNICAL_PARTNERS.map((partner) => (
              <article key={partner.name} className="card partner-card technical">
                <CardBody>
                  <div className="partner-header">
                    <span className="partner-logo" aria-hidden="true">{partner.logo}</span>
                    <div>
                      <h3>{partner.name}</h3>
                      <span className="partner-since">Partenaire depuis {partner.since}</span>
                    </div>
                  </div>
                  <p className="partner-role">{partner.role}</p>
                  <span className="partner-type technical">Technique</span>
                </CardBody>
              </article>
            ))}
          </div>
        </section>

        {/* Financial */}
        <section aria-labelledby="financial-title" style={{ marginTop: 'var(--spacing-12)' }}>
          <SectionHeader id="financial-title" title="Partenaires financiers" subtitle="Bailleurs institutionnels et donateurs — 100% transparents" />
          <div className="partners-grid">
            {FINANCIAL_PARTNERS.map((partner) => (
              <article key={partner.name} className="card partner-card financial">
                <CardBody>
                  <div className="partner-header">
                    <span className="partner-logo" aria-hidden="true">{partner.logo}</span>
                    <div>
                      <h3>{partner.name}</h3>
                      <span className="partner-since">Partenaire depuis {partner.since}</span>
                    </div>
                  </div>
                  <p className="partner-role">{partner.role}</p>
                  <span className="partner-type financial">Financier</span>
                </CardBody>
              </article>
            ))}
          </div>

          <div className="transparency-note card" style={{ marginTop: 'var(--spacing-6)' }}>
            <CardBody>
              <div className="transparency-content">
                <Icon name="shield-check" size={24} />
                <div>
                  <h4>Transparence financière totale</h4>
                  <p>Tous les financements sont publics : montants, durées, conditions. Comptes annuels certifiés par expert-comptable, publiés sur <a href="https://github.com/medinafrica/financial-reports" target="_blank" rel="noopener">GitHub</a>. Aucun financement conditionnel à l'orientation médicale ou au choix technologique.</p>
                </div>
              </div>
            </CardBody>
          </div>
        </section>

        {/* Academic */}
        <section aria-labelledby="academic-title" style={{ marginTop: 'var(--spacing-12)' }}>
          <SectionHeader id="academic-title" title="Partenaires académiques" subtitle="Universités africaines — évaluation clinique, formation, recherche" />
          <div className="partners-grid">
            {ACADEMIC_PARTNERS.map((partner) => (
              <article key={partner.name} className="card partner-card academic">
                <CardBody>
                  <div className="partner-header">
                    <span className="partner-logo" aria-hidden="true">{partner.logo}</span>
                    <div>
                      <h3>{partner.name}</h3>
                      <span className="partner-since">Partenaire depuis {partner.since}</span>
                    </div>
                  </div>
                  <p className="partner-role">{partner.role}</p>
                  <span className="partner-type academic">Académique</span>
                </CardBody>
              </article>
            ))}
          </div>
        </section>

        {/* Open Source */}
        <section aria-labelledby="oss-title" style={{ marginTop: 'var(--spacing-12)' }}>
          <SectionHeader id="oss-title" title="Technologies open source" subtitle="Notre stack est 100% open source (AGPL-3.0 pour notre code, licences permissives pour les dépendances)" />
          <div className="partners-grid">
            {OPEN_SOURCE.map((tech) => (
              <article key={tech.name} className="card partner-card oss">
                <CardBody>
                  <div className="partner-header">
                    <span className="partner-logo" aria-hidden="true">📦</span>
                    <div>
                      <h3>{tech.name}</h3>
                    </div>
                  </div>
                  <p className="partner-role">{tech.role}</p>
                  <span className="partner-type oss">Open Source</span>
                </CardBody>
              </article>
            ))}
          </div>
        </section>

        {/* Become Partner */}
        <section aria-labelledby="join-title" style={{ marginTop: 'var(--spacing-16)', textAlign: 'center' }}>
          <SectionHeader id="join-title" title="Devenir partenaire" />
          <div className="card" style={{ maxWidth: '700px', margin: '0 auto' }}>
            <CardBody style={{ textAlign: 'center' }}>
              <h3>Vous partagez notre mission ?</h3>
              <p style={{ color: 'var(--color-ink-soft)', marginBottom: 'var(--spacing-6)' }}>
                Nous cherchons des partenaires pour étendre le pilote à 6 pays d'ici 2028 :
                ministères de la santé, ordres des médecins, bailleurs, universités, ONG locales.
              </p>
              <div style={{ display: 'flex', gap: 'var(--spacing-3)', justifyContent: 'center', flexWrap: 'wrap' }}>
                <a href="mailto:partenariats@medinafrica.org" className="btn btn-primary btn-lg">
                  <Icon name="mail" size={18} />
                  Nous contacter
                </a>
                <Link to="/don" className="btn btn-secondary btn-lg">
                  <Icon name="gift" size={18} />
                  Soutenir financièrement
                </Link>
              </div>
            </CardBody>
          </div>
        </section>
      </main>

      <footer className="page-footer no-print">
        <div className="container">
          <p><Link to="/">Accueil</Link> · <Link to="/impact">Impact</Link> · <Link to="/don">Faire un don</Link> · <a href="mailto:partenariats@medinafrica.org">partenariats@medinafrica.org</a></p>
        </div>
      </footer>
    </div>
  );
}