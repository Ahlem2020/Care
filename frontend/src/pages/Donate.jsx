import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Icon, Button, Card, CardBody, CardHeader, SectionHeader, Input, KPICard } from '../components/ui';

const DONATION_TIERS = [
  { amount: 10, label: 'Un rendez-vous', desc: 'Finance une téléconsultation complète pour un patient', icon: 'calendar-check' },
  { amount: 25, label: 'Une journée médecin', desc: 'Couvre les créneaux bénévoles d\'un médecin pour une journée', icon: 'user-check' },
  { amount: 50, label: 'Une semaine de médocs', desc: 'Vérification de 500 médicaments via nos APIs partenaires', icon: 'pill' },
  { amount: 100, label: 'Un mois de serveur', desc: 'Hébergement base de données santé (région pays pilote)', icon: 'database' },
  { amount: 250, label: 'Formation vérificateur', desc: 'Formation d\'un vérificateur pays (entretiens, outils)', icon: 'graduation-cap' },
  { amount: 500, label: 'Déploiement pays', desc: 'Contribution au lancement dans un nouveau pays pilote', icon: 'globe' },
];

const IMPACT_STATS = [
  { label: 'Dons collectés 2024', value: '€127 450', trend: { label: '+23% vs 2023', direction: 'up' }, icon: <Icon name="gift" size={20} /> },
  { label: 'Donateurs uniques', value: '3 247', trend: { label: '+412 ce mois', direction: 'up' }, icon: <Icon name="users" size={20} /> },
  { label: 'Dons récurrents', value: '68 %', trend: { label: 'Stable', direction: 'up' }, icon: <Icon name="repeat" size={20} /> },
  { label: 'Coût par consultation', value: '€24.30', trend: { label: 'Optimisé -12%', direction: 'up' }, icon: <Icon name="trending-down" size={20} /> },
];

const FINANCIAL_BREAKDOWN = [
  { category: 'Infrastructure cloud (pays pilotes)', percentage: 38, amount: '€48 431', color: 'ink' },
  { category: 'Inférence IA (GPU vLLM)', percentage: 22, amount: '€28 039', color: 'accent' },
  { category: 'Vérification médicaments (APIs)', percentage: 15, amount: '€19 118', color: 'ok' },
  { category: 'Visio (Jitsi + TURN)', percentage: 10, amount: '€12 745', color: 'warn' },
  { category: 'SMS/WhatsApp (rappels, OTP)', percentage: 8, amount: '€10 196', color: 'ink-soft' },
  { category: 'Fonctionnement association', percentage: 7, amount: '€8 921', color: 'ink-muted' },
];

const TESTIMONIALS = [
  {
    name: 'Dr. Amadou Ba',
    role: 'Médecin vérifié, Dakar',
    text: 'Chaque don finance directement du temps médical pour des patients qui n\'auraient pas accès aux soins. Je vois l\'impact chaque jour dans ma salle d\'attente virtuelle.',
    avatar: 'AB',
  },
  {
    name: 'Fatou S.',
    role: 'Donatrice mensuelle, Paris',
    text: 'J\'aime la transparence : je vois exactement où va mon don. Le reçu fiscal est automatique. C\'est le don le plus efficace que je fasse.',
    avatar: 'FS',
  },
  {
    name: 'Prof. Kouassi',
    role: 'Vérificateur pays, Abidjan',
    text: 'Les fonds permettent de former des vérificateurs locaux et d\'héberger les données en Côte d\'Ivoire. C\'est la souveraineté des données en action.',
    avatar: 'PK',
  },
];

export default function Donate() {
  const [selectedTier, setSelectedTier] = useState(null);
  const [customAmount, setCustomAmount] = useState('');
  const [frequency, setFrequency] = useState('once'); // 'once' | 'monthly'
  const [step, setStep] = useState('amount'); // 'amount' | 'details' | 'confirmation'
  const [donorInfo, setDonorInfo] = useState({
    firstName: '',
    lastName: '',
    email: '',
    country: 'France',
    anonymous: false,
    newsletter: true,
  });
  const [processing, setProcessing] = useState(false);
  const [completed, setCompleted] = useState(false);

  const amount = selectedTier ? selectedTier.amount : (customAmount ? parseInt(customAmount) : 0);
  const isValidAmount = amount >= 5;

  const handleTierSelect = (tier) => {
    setSelectedTier(tier);
    setCustomAmount('');
  };

  const handleNext = () => {
    if (isValidAmount) {
      setStep('details');
    }
  };

  const handleBack = () => {
    setStep(prev => prev === 'details' ? 'amount' : 'details');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!donorInfo.firstName || !donorInfo.lastName || !donorInfo.email) return;
    setProcessing(true);
    await new Promise(resolve => setTimeout(resolve, 2000));
    setProcessing(false);
    setCompleted(true);
  };

  if (completed) {
    return (
      <div className="donate">
        <div className="container" style={{ maxWidth: '600px', padding: 'var(--spacing-16) var(--spacing-4)', textAlign: 'center' }}>
          <div className="success-icon" style={{ marginBottom: 'var(--spacing-6)' }}>
            <Icon name="check-circle" size={80} style={{ color: 'var(--color-ok)' }} />
          </div>
          <h1>Merci pour votre don !</h1>
          <p style={{ color: 'var(--color-ink-soft)', marginBottom: 'var(--spacing-6)', maxWidth: '500px', margin: '0 auto var(--spacing-6)' }}>
            Votre don de <strong>{frequency === 'monthly' ? amount + ' €/mois' : amount + ' €'}</strong> a été enregistré.
            {frequency === 'monthly' ? 'Il sera prélevé automatiquement chaque mois.' : 'Un reçu fiscal vous sera envoyé par email sous 24h.'}
          </p>
          <div className="card" style={{ textAlign: 'left', marginBottom: 'var(--spacing-6)' }}>
            <CardBody>
              <h4 style={{ marginBottom: 'var(--spacing-3)' }}>Votre don finance :</h4>
              <ul style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-2)', color: 'var(--color-ink-soft)' }}>
                <li><Icon name="check" size={16} style={{ color: 'var(--color-ok)' }} /> Infrastructure cloud pays pilotes</li>
                <li><Icon name="check" size={16} style={{ color: 'var(--color-ok)' }} /> Inférence IA MedGemma 2</li>
                <li><Icon name="check" size={16} style={{ color: 'var(--color-ok)' }} /> Vérification médicaments</li>
                <li><Icon name="check" size={16} style={{ color: 'var(--color-ok)' }} /> Visio chiffrée Jitsi</li>
              </ul>
            </CardBody>
          </div>
          <div style={{ display: 'flex', gap: 'var(--spacing-3)', justifyContent: 'center', flexWrap: 'wrap' }}>
            <Link to="/impact" className="btn btn-primary btn-lg">
              <Icon name="trending-up" size={18} />
              Voir l'impact
            </Link>
            <Link to="/" className="btn btn-secondary btn-lg">
              <Icon name="home" size={18} />
              Retour à l'accueil
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="donate">
      <a href="#main-content" className="skip-link">Aller au contenu principal</a>

      <header className="page-header no-print">
        <div className="container">
          <Link to="/" className="back-link">
            <Icon name="chevron-left" size={20} />
            Accueil
          </Link>
          <h1>Soutenir Med'in Africa</h1>
          <p className="page-subtitle">
            100% de votre don finance la plateforme : infrastructure, IA, vérification médicaments, visio.
            Association loi 1901 — Reçu fiscal automatique (France) — Comptes publics.
          </p>
        </div>
      </header>

      <main id="main-content" className="container">
        {/* Impact KPIs */}
        <section aria-labelledby="impact-title">
          <SectionHeader id="impact-title" title="Votre impact en chiffres" subtitle="Données 2024 — Comptes certifiés par expert-comptable" />
          <div className="grid-4">
            {IMPACT_STATS.map((kpi) => (
              <KPICard key={kpi.label} {...kpi} />
            ))}
          </div>
        </section>

        {/* Step 1: Amount */}
        {step === 'amount' && (
          <section aria-labelledby="amount-title" style={{ marginTop: 'var(--spacing-12)' }}>
            <SectionHeader id="amount-title" title="Choisir un montant" subtitle="Don unique ou mensuel — À partir de 5 €" />
            <div className="grid-3" style={{ marginBottom: 'var(--spacing-8)' }}>
              {DONATION_TIERS.map((tier) => (
                <article
                  key={tier.amount}
                  className={`card donation-tier ${selectedTier?.amount === tier.amount ? 'selected' : ''}`}
                  onClick={() => handleTierSelect(tier)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') handleTierSelect(tier); }}
                >
                  <CardBody style={{ textAlign: 'center' }}>
                    <div className="tier-icon">
                      <Icon name={tier.icon} size={28} />
                    </div>
                    <h3>{tier.amount} €</h3>
                    <p className="tier-label">{tier.label}</p>
                    <p className="tier-desc">{tier.desc}</p>
                  </CardBody>
                </article>
              ))}
            </div>

            <div className="card custom-tier">
              <CardBody style={{ textAlign: 'center' }}>
                <label className="field-label" style={{ display: 'block', textAlign: 'left' }}>Ou montant libre (min 5 €)</label>
                <div className="custom-amount-input">
                  <span className="currency-symbol">€</span>
                  <input
                    type="number"
                    min="5"
                    step="1"
                    value={customAmount}
                    onChange={(e) => { setCustomAmount(e.target.value); setSelectedTier(null); }}
                    placeholder="25"
                    className="field-input"
                    style={{ width: '120px', textAlign: 'center', fontSize: 'var(--text-2xl)', fontWeight: 'var(--font-weight-bold)' }}
                  />
                </div>
                <p className="field-hint">Montant libre — Reçu fiscal à partir de 20 € (France)</p>
              </CardBody>
            </div>

            {/* Frequency */}
            <div className="card frequency-selector" style={{ marginTop: 'var(--spacing-6)' }}>
              <CardBody>
                <h4 style={{ marginBottom: 'var(--spacing-4)' }}>Fréquence</h4>
                <div className="frequency-options">
                  <label className={`frequency-option ${frequency === 'once' ? 'selected' : ''}`}>
                    <input
                      type="radio"
                      name="frequency"
                      value="once"
                      checked={frequency === 'once'}
                      onChange={(e) => setFrequency(e.target.value)}
                    />
                    <div>
                      <strong>Don unique</strong>
                      <span>Prélèvement immédiat</span>
                    </div>
                  </label>
                  <label className={`frequency-option ${frequency === 'monthly' ? 'selected' : ''}`}>
                    <input
                      type="radio"
                      name="frequency"
                      value="monthly"
                      checked={frequency === 'monthly'}
                      onChange={(e) => setFrequency(e.target.value)}
                    />
                    <div>
                      <strong>Don mensuel</strong>
                      <span>Prélèvement automatique chaque mois — Annulable à tout moment</span>
                    </div>
                  </label>
                </div>
              </CardBody>
            </div>

            <div style={{ textAlign: 'center', marginTop: 'var(--spacing-6)' }}>
              <Button
                variant="primary"
                size="lg"
                className="w-full"
                onClick={handleNext}
                disabled={!isValidAmount}
              >
                Continuer
                <Icon name="chevron-right" size={18} />
              </Button>
            </div>
          </section>
        )}

        {/* Step 2: Details */}
        {step === 'details' && (
          <section aria-labelledby="details-title" style={{ marginTop: 'var(--spacing-12)' }}>
            <SectionHeader id="details-title" title="Vos coordonnées" subtitle="Pour le reçu fiscal et la confirmation" />
            <form onSubmit={handleSubmit} className="card">
              <CardBody>
                <div className="donation-summary">
                  <h4>Récapitulatif</h4>
                  <div className="summary-row">
                    <span>Montant</span>
                    <strong>{frequency === 'monthly' ? amount + ' €/mois' : amount + ' €'}</strong>
                  </div>
                  <div className="summary-row">
                    <span>Fréquence</span>
                    <span>{frequency === 'monthly' ? 'Mensuel (résiliable à tout moment)' : 'Unique'}</span>
                  </div>
                </div>

                <div className="form-grid" style={{ marginTop: 'var(--spacing-6)' }}>
                  <Input
                    label="Prénom *"
                    placeholder="Fatou"
                    value={donorInfo.firstName}
                    onChange={(e) => setDonorInfo(prev => ({ ...prev, firstName: e.target.value }))}
                    required
                  />
                  <Input
                    label="Nom *"
                    placeholder="Sow"
                    value={donorInfo.lastName}
                    onChange={(e) => setDonorInfo(prev => ({ ...prev, lastName: e.target.value }))}
                    required
                  />
                  <Input
                    label="Email *"
                    type="email"
                    placeholder="fatou@email.com"
                    value={donorInfo.email}
                    onChange={(e) => setDonorInfo(prev => ({ ...prev, email: e.target.value }))}
                    required
                  />
                  <Input
                    label="Pays de résidence"
                    value={donorInfo.country}
                    onChange={(e) => setDonorInfo(prev => ({ ...prev, country: e.target.value }))}
                    as="select"
                  >
                    <option value="France">France</option>
                    <option value="Sénégal">Sénégal</option>
                    <option value="Côte d'Ivoire">Côte d'Ivoire</option>
                    <option value="Autre">Autre</option>
                  </Input>
                </div>

                <div className="checkbox-group" style={{ marginTop: 'var(--spacing-4)' }}>
                  <label className="checkbox-option">
                    <input
                      type="checkbox"
                      checked={donorInfo.anonymous}
                      onChange={(e) => setDonorInfo(prev => ({ ...prev, anonymous: e.target.checked }))}
                    />
                    <span>Don anonyme (nom non affiché dans la liste des donateurs)</span>
                  </label>
                  <label className="checkbox-option">
                    <input
                      type="checkbox"
                      checked={donorInfo.newsletter}
                      onChange={(e) => setDonorInfo(prev => ({ ...prev, newsletter: e.target.checked }))}
                    />
                    <span>Recevoir la newsletter d'impact (trimestrielle)</span>
                  </label>
                </div>
              </CardBody>
              <CardFooter>
                <div className="footer-actions">
                  <Button type="button" variant="ghost" onClick={handleBack}>
                    <Icon name="chevron-left" size={16} />
                    Modifier le montant
                  </Button>
                  <Button type="submit" variant="primary" loading={processing}>
                    <Icon name="credit-card" size={16} />
                    {processing ? 'Traitement…' : `Payer ${frequency === 'monthly' ? amount + ' €/mois' : amount + ' €'}`}
                  </Button>
                </div>
              </CardFooter>
            </form>
          </section>
        )}

        {/* Financial Transparency */}
        <section aria-labelledby="transparency-title" style={{ marginTop: 'var(--spacing-16)' }}>
          <SectionHeader id="transparency-title" title="Transparence financière" subtitle="Répartition des dépenses 2024 — Comptes certifiés" />
          <div className="grid-2">
            <article className="card">
              <CardBody>
                <h4 style={{ marginBottom: 'var(--spacing-4)' }}>Répartition par catégorie</h4>
                <div className="breakdown-list">
                  {FINANCIAL_BREAKDOWN.map((item) => (
                    <div key={item.category} className="breakdown-item">
                      <div className="breakdown-info">
                        <span className="breakdown-name">{item.category}</span>
                        <span className="breakdown-amount">{item.amount}</span>
                      </div>
                      <div className="breakdown-bar" style={{ width: '120px', height: '8px', background: 'var(--color-line)', borderRadius: '4px', overflow: 'hidden' }}>
                        <div className="breakdown-fill" style={{
                          width: `${item.percentage}%`,
                          height: '100%',
                          background: `var(--color-${item.color})`,
                          borderRadius: '4px',
                          transition: 'width 0.5s ease',
                        }} />
                      </div>
                      <span className="breakdown-pct">{item.percentage}%</span>
                    </div>
                  ))}
                </div>
              </CardBody>
            </article>

            <article className="card">
              <CardBody>
                <h4 style={{ marginBottom: 'var(--spacing-4)' }}>Engagements</h4>
                <ul className="commitments-list">
                  <li><Icon name="check-circle" size={16} style={{ color: 'var(--color-ok)' }} /> <strong>0% frais de collecte :</strong> Tous les coûts de transaction sont couverts par l'association, 100% du don va à la mission.</li>
                  <li><Icon name="check-circle" size={16} style={{ color: 'var(--color-ok)' }} /> <strong>Comptes publics :</strong> Comptes annuels certifiés publiés sur <a href="https://github.com/medinafrica/financial-reports" target="_blank" rel="noopener">GitHub</a>.</li>
                  <li><Icon name="check-circle" size={16} style={{ color: 'var(--color-ok)' }} /> <strong>Reçu fiscal auto :</strong> Émis sous 24h pour dons ≥ 20 € (France, art. 200 CGI).</li>
                  <li><Icon name="check-circle" size={16} style={{ color: 'var(--color-ok)' }} /> <strong>Résiliable :</strong> Dons mensuels annulables en 1 clic depuis l'espace donateur ou par email.</li>
                  <li><Icon name="check-circle" size={16} style={{ color: 'var(--color-ok)' }} /> <strong>Pas de conditionnalité :</strong> Aucun bailleur n'influence les choix médicaux, techniques ou géographiques.</li>
                </ul>
              </CardBody>
            </article>
          </div>
        </section>

        {/* Testimonials */}
        <section aria-labelledby="testimonials-title" style={{ marginTop: 'var(--spacing-16)' }}>
          <SectionHeader id="testimonials-title" title="Ils soutiennent Med'in Africa" />
          <div className="grid-3">
            {TESTIMONIALS.map((t) => (
              <article key={t.name} className="card testimonial-card">
                <CardBody>
                  <div className="testimonial-header">
                    <div className="avatar" style={{ background: 'var(--color-accent-soft)', color: 'var(--color-accent)' }}>{t.avatar}</div>
                    <div>
                      <strong>{t.name}</strong>
                      <span className="testimonial-role">{t.role}</span>
                    </div>
                  </div>
                  <p className="testimonial-text">"{t.text}"</p>
                </CardBody>
              </article>
            ))}
          </div>
        </section>

        {/* Other ways to help */}
        <section aria-labelledby="other-ways-title" style={{ marginTop: 'var(--spacing-16)', textAlign: 'center' }}>
          <SectionHeader id="other-ways-title" title="Autres façons d'aider" />
          <div className="grid-3">
            <article className="card">
              <CardBody style={{ textAlign: 'center' }}>
                <div className="help-icon">
                  <Icon name="share" size={28} />
                </div>
                <h3>Parlez-en</h3>
                <p>Partagez Med'in Africa auprès de vos réseaux, médecins, pharmacies, associations locales.</p>
              </CardBody>
            </article>
            <article className="card">
              <CardBody style={{ textAlign: 'center' }}>
                <div className="help-icon">
                  <Icon name="code" size={28} />
                </div>
                <h3>Contribuez au code</h3>
                <p>Développeurs, designers, traducteurs : rejoignez-nous sur <a href="https://github.com/medinafrica" target="_blank" rel="noopener">GitHub</a> (AGPL-3.0).</p>
              </CardBody>
            </article>
            <article className="card">
              <CardBody style={{ textAlign: 'center' }}>
                <div className="help-icon">
                  <Icon name="mail" size={28} />
                </div>
                <h3>Devenez ambassadeur</h3>
                <p>Représentez Med'in Africa dans votre pays/région. Contact : <a href="mailto:ambassadeurs@medinafrica.org">ambassadeurs@medinafrica.org</a></p>
              </CardBody>
            </article>
          </div>
        </section>
      </main>

      <footer className="page-footer no-print">
        <div className="container">
          <p>Association loi 1901 — SIRET : XXXXXXXXXXXX — <Link to="/legal/mentions">Mentions légales</Link> · <a href="mailto:dons@medinafrica.org">dons@medinafrica.org</a></p>
        </div>
      </footer>
    </div>
  );
}