import { Link } from 'react-router-dom';
import { Icon, Card, CardBody, SectionHeader, Button } from '../components/ui';

const PATIENT_JOURNEY = [
  {
    step: '01',
    title: 'Inscription par téléphone',
    desc: 'Entrez votre numéro, recevez un code SMS (OTP). L\'email est facultatif. Aucune donnée bancaire demandée.',
    icon: 'phone',
    details: [
      'Authentification forte par SMS',
      'Profil créé en 30 secondes',
      'Choix de la langue (FR/EN/AR)',
    ],
  },
  {
    step: '02',
    title: 'Consentements séparés',
    desc: 'Deux consentements distincts et révocables : traitement des données de santé, et usage de l\'IA (MedGemma 2).',
    icon: 'shield-check',
    details: [
      'Consentement données (RGPD + lois locales)',
      'Consentement IA (transparent, révocable)',
      'Modifiables à tout moment dans le dossier',
    ],
  },
  {
    step: '03',
    title: 'Recherche de médecin',
    desc: 'Filtrez par spécialité, langue, pays, disponibilité immédiate. Tous les médecins sont vérifiés par leur Ordre national.',
    icon: 'search',
    details: [
      '16+ spécialités disponibles',
      '10+ langues dont langues africaines',
      'Disponibilité temps réel',
      'Fiche médecin complète (diplômes, avis)',
    ],
  },
  {
    step: '04',
    title: 'Pré-triage IA (optionnel)',
    desc: 'Questionnaire guidé par l\'IA avant le rendez-vous. Orientation immédiate vers les urgences si signe d\'alerte (règles déterministes prioritaires).',
    icon: 'brain',
    details: [
      'Niveau d\'urgence 1 à 4',
      'Résumé pour le médecin',
      'Règles d\'alerte codées en dur',
      'Jamais de diagnostic autonome',
    ],
  },
  {
    step: '05',
    title: 'Prise de rendez-vous',
    desc: 'Choisissez un créneau ou rejoignez la file « premier médecin disponible ». Confirmation et rappels par SMS/WhatsApp (J-1 et H-1).',
    icon: 'calendar-check',
    details: [
      'Créneaux bénévoles récurrents',
      'File d\'attente prioritaire',
      'Rappels SMS + WhatsApp',
      'Report/annulation en 1 clic',
    ],
  },
  {
    step: '06',
    title: 'Téléconsultation',
    desc: 'Vidéo HD, bascule auto en audio, puis messagerie si la connexion chute. Aucune donnée enregistrée par défaut. Chiffrement DTLS-SRTP.',
    icon: 'video',
    details: [
      'Audio utilisable à 64 kbit/s (3G)',
      'Envoi photos/documents pendant la consultation',
      'Notes structurées (motif, examen, diagnostic, conduite)',
      'Assistant IA intégré (MedGemma 2)',
    ],
  },
  {
    step: '07',
    title: 'Ordonnance & suivi',
    desc: 'Ordonnance numérique signée avec QR code vérifiable par le pharmacien. Base de médicaments par pays avec alertes d\'interaction et dosage.',
    icon: 'pill',
    details: [
      'PDF signé + QR code vérifiable',
      'Base médicaments par pays',
      'Alertes interactions/dosages',
      'Dossier médical accessible hors ligne',
    ],
  },
];

const DOCTOR_JOURNEY = [
  {
    step: '01',
    title: 'Inscription guidée',
    desc: 'Formulaire en 4 étapes : infos, diplômes/justificatifs (chiffrés), exercice, révision. Pièces : diplôme, pièce d\'identité, attestation Ordre (< 3 mois).',
    icon: 'user-plus',
  },
  {
    step: '02',
    title: 'Vérification par le pays',
    desc: 'File de vérification par pays. Visio d\'entretien 15 min avec un vérificateur pays. Statuts : en attente → entretien → validé / refusé (motif).',
    icon: 'shield-check',
  },
  {
    step: '03',
    title: 'Profil public & agenda',
    desc: 'Profil visible dans l\'annuaire (spécialités, langues, pays, badge vérifié). Agenda : créneaux bénévoles récurrents, fuseaux horaires, statut « dispo maintenant ».',
    icon: 'calendar',
  },
  {
    step: '04',
    title: 'Salle d\'attente virtuelle',
    desc: 'Résumé du pré-triage IA, niveau d\'urgence, documents du patient. Le médecin prépare la consultation avant d\'entrer.',
    icon: 'users',
  },
  {
    step: '05',
    title: 'Consultation assistée par IA',
    desc: 'Vidéo/audio/chat. Notes structurées. Assistant IA : résumé clinique, aide à la décision (sources OMS/ministères), scores/dosages (outils déterministes), pré-lecture images, dictée.',
    icon: 'spark',
  },
  {
    step: '06',
    title: 'Ordonnance & télé-expertise',
    desc: 'E-prescription depuis base pays (alertes interactions). Demande d\'avis asynchrone à un confrère. Attestation de bénévolat générée automatiquement.',
    icon: 'clipboard-check',
  },
];

const TECH_HIGHLIGHTS = [
  { icon: 'wifi-off', title: 'Hors ligne d\'abord', desc: 'PWA < 300 Ko, service worker, dossier/ordonnances/RV consultables offline, envois en file d\'attente.' },
  { icon: 'lock', title: 'Données souveraines', desc: 'Base santé hébergée dans la région du pays, chiffrement champ par champ (AES-256), clés en KMS, rotation annuelle.' },
  { icon: 'shield', title: 'Audit immuable', desc: 'Journal d\'audit append-only (acteur, action, ressource, motif, IP), trigger PostgreSQL interdisant MAJ/SUP, export quotidien hors système.' },
  { icon: 'languages', title: 'Multilingue & RTL', desc: 'FR/EN/AR au pilote (RTL natif), swahili/haoussa/wolof ensuite. Pictogrammes + audio pour faible alphabétisation.' },
  { icon: 'zap', title: 'IA éthique', desc: 'MedGemma 2 (26B cloud / E4B local). 8 cas d\'usage. Règles d\'urgence déterministes prioritaires. Docteur dans la boucle. Évaluation 300 cas avant pilote.' },
  { icon: 'pill', title: 'Médicaments sûrs', desc: '3 résultats seulement : authentifié / non vérifiable / suspect+signalement. Jamais « faux ». Anonyme, ville seule. API mPedigree/Sproxil/PharmaSecure + registre national + alertes OMS.' },
];

export default function HowItWorks() {
  return (
    <div className="how-it-works">
      <a href="#main-content" className="skip-link">Aller au contenu principal</a>

      <header className="page-header no-print">
        <div className="container">
          <Link to="/" className="back-link">
            <Icon name="chevron-left" size={20} />
            Accueil
          </Link>
          <h1>Comment ça marche</h1>
          <p className="page-subtitle">
            Quatre parcours pour comprendre Med'in Africa : patient, médecin, technique, et les principes qui nous guident.
          </p>
        </div>      </header>

      <main id="main-content" className="container">
        {/* Patient Journey */}
        <section aria-labelledby="patient-journey-title">
          <SectionHeader id="patient-journey-title" title="Parcours patient" subtitle="De l'inscription à l'ordonnance, en 7 étapes simples" />
          <div className="journey-timeline">
            {PATIENT_JOURNEY.map((step, index) => (
              <article key={step.step} className="journey-step">
                <div className="step-marker">
                  <span className="step-number">{step.step}</span>
                  <div className="step-line" />
                </div>
                <div className="step-content">
                  <div className="step-icon">
                    <Icon name={step.icon} size={24} />
                  </div>
                  <div className="step-text">
                    <h3>{step.title}</h3>
                    <p>{step.desc}</p>
                    <ul className="step-details">
                      {step.details.map((detail, i) => (
                        <li key={i}>
                          <Icon name="check" size={14} style={{ color: 'var(--color-ok)' }} />
                          {detail}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* Doctor Journey */}
        <section aria-labelledby="doctor-journey-title" style={{ marginTop: 'var(--spacing-16)' }}>
          <SectionHeader id="doctor-journey-title" title="Parcours médecin" subtitle="De l'inscription à la consultation, en 6 étapes" />
          <div className="journey-grid">
            {DOCTOR_JOURNEY.map((step) => (
              <article key={step.step} className="card journey-card">
                <CardBody>
                  <div className="journey-step-header">
                    <span className="journey-step-number">{step.step}</span>
                    <div className="journey-step-icon">
                      <Icon name={step.icon} size={24} />
                    </div>
                  </div>
                  <h3>{step.title}</h3>
                  <p>{step.desc}</p>
                </CardBody>
              </article>
            ))}
          </div>
        </section>

        {/* Technical Highlights */}
        <section aria-labelledby="tech-title" style={{ marginTop: 'var(--spacing-16)' }}>
          <SectionHeader id="tech-title" title="Choix techniques forts" subtitle="Six décisions d'architecture qui font la différence" />
          <div className="grid-3">
            {TECH_HIGHLIGHTS.map((item) => (
              <article key={item.title} className="card tech-card">
                <CardBody>
                  <div className="tech-icon">
                    <Icon name={item.icon} size={28} />
                  </div>
                  <h3>{item.title}</h3>
                  <p>{item.desc}</p>
                </CardBody>
              </article>
            ))}
          </div>
        </section>

        {/* Principles */}
        <section aria-labelledby="principles-title" style={{ marginTop: 'var(--spacing-16)' }}>
          <SectionHeader id="principles-title" title="Nos principes directeurs" subtitle="Ce qui guide chaque décision produit et technique" />
          <div className="grid-3">
            {[
              { icon: 'gift', title: 'Gratuité radicale', desc: 'Aucun frais pour patients ni médecins. Soutenu par dons, subventions, partenariats institutionnels. Pas de publicité, pas de vente de données.' },
              { icon: 'user-check', title: 'Médecin dans la boucle', desc: 'L\'IA propose, le médecin dispose. Règles de sécurité déterministes toujours prioritaires sur le modèle. Aucune décision clinique autonome.' },
              { icon: 'smartphone', title: 'Mobile & faible connexion d\'abord', desc: 'Conçu pour Android 2 Go RAM sur 3G instable. PWA < 300 Ko. Audio seul à 64 kbit/s. Mode hors ligne natif.' },
              { icon: 'database', title: 'Données de santé souveraines', desc: 'Hébergement local par pays. Chiffrement au repos + champ par champ. Audit trail complet. Aucune surveillance, aucun profilage.' },
              { icon: 'accessibility', title: 'Accessibilité par défaut', desc: 'WCAG 2.2 AA. RTL (arabe). Pictogrammes + audio pour faible alphabétisation. Testé sur terminaux d\'entrée de gamme.' },
              { icon: 'github', title: 'Open source & transparence', desc: 'AGPL-3.0. Code auditable. Pas de dépendance payante irremplaçable. Gouvernance associative. Rapports d\'impact publics.' },
            ].map((principle) => (
              <article key={principle.title} className="card principle-card">
                <CardBody>
                  <div className="principle-icon">
                    <Icon name={principle.icon} size={28} />
                  </div>
                  <h3>{principle.title}</h3>
                  <p>{principle.desc}</p>
                </CardBody>
              </article>
            ))}
          </div>
        </section>

        {/* CTA */}
        <section className="how-cta" style={{ marginTop: 'var(--spacing-16)', textAlign: 'center' }}>
          <h2>Prêt à essayer ?</h2>
          <p style={{ color: 'var(--color-ink-soft)', marginBottom: 'var(--spacing-6)', maxWidth: '600px', margin: '0 auto var(--spacing-6)' }}>
            Rejoignez des milliers de patients et médecins sur Med'in Africa.
          </p>
          <div style={{ display: 'flex', gap: 'var(--spacing-3)', justifyContent: 'center', flexWrap: 'wrap' }}>
            <Link to="/medecins" className="btn btn-primary btn-lg">
              <Icon name="users" size={18} />
              Trouver un médecin
            </Link>
            <Link to="/je-suis-medecin" className="btn btn-secondary btn-lg">
              <Icon name="user-plus" size={18} />
              Devenir médecin bénévole
            </Link>
            <Link to="/verifier-medicament" className="btn btn-accent btn-lg">
              <Icon name="pill" size={18} />
              Vérifier un médicament
            </Link>
          </div>
        </section>
      </main>

      <footer className="page-footer no-print">
        <div className="container">
          <p><Link to="/">Accueil</Link> · <Link to="/medecins">Annuaire</Link> · <Link to="/verifier-medicament">Vérifier médicament</Link> · <Link to="/legal/charte-ia">Charte IA</Link></p>
        </div>
      </footer>
    </div>
  );
}