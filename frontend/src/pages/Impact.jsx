import { Link } from 'react-router-dom';
import { Icon, Card, CardBody, CardHeader, KPICard, SectionHeader, Button } from '../components/ui';

const IMPACT_KPIS = [
  { label: 'Médecins vérifiés', value: '157', trend: { label: '+12 ce mois', direction: 'up' }, icon: <Icon name="user-check" size={20} /> },
  { label: 'Consultations réalisées', value: '5 247', trend: { label: '+342 ce mois', direction: 'up' }, icon: <Icon name="stethoscope" size={20} /> },
  { label: 'Patients uniques', value: '3 891', trend: { label: '+287 ce mois', direction: 'up' }, icon: <Icon name="users" size={20} /> },
  { label: 'Pays actifs', value: '2', trend: { label: 'Sénégal, Côte d\'Ivoire', direction: 'up' }, icon: <Icon name="globe" size={20} /> },
  { label: 'Médicaments vérifiés', value: '12 847', trend: { label: '+1 203 ce mois', direction: 'up' }, icon: <Icon name="pill" size={20} /> },
  { label: 'Signalements transmis', value: '23', trend: { label: '5 ce mois', direction: 'up' }, icon: <Icon name="alert-triangle" size={20} /> },
  { label: 'Heures de bénévolat', value: '1 847 h', trend: { label: '+156 h ce mois', direction: 'up' }, icon: <Icon name="clock" size={20} /> },
  { label: 'Taux satisfaction', value: '96 %', trend: { label: 'Stable', direction: 'up' }, icon: <Icon name="star" size={20} /> },
];

const MONTHLY_DATA = [
  { month: 'Juil', doctors: 120, consultations: 3200, patients: 2100 },
  { month: 'Août', doctors: 135, consultations: 3800, patients: 2500 },
  { month: 'Sep', doctors: 142, consultations: 4100, patients: 2800 },
  { month: 'Oct', doctors: 148, consultations: 4500, patients: 3100 },
  { month: 'Nov', doctors: 152, consultations: 4900, patients: 3500 },
  { month: 'Déc', doctors: 157, consultations: 5247, patients: 3891 },
];

const SPECIALTY_BREAKDOWN = [
  { specialty: 'Médecine générale', consultations: 1847, percentage: 35 },
  { specialty: 'Pédiatrie', consultations: 942, percentage: 18 },
  { specialty: 'Gynécologie-Obstétrique', consultations: 734, percentage: 14 },
  { specialty: 'Cardiologie', consultations: 521, percentage: 10 },
  { specialty: 'Dermatologie', consultations: 412, percentage: 8 },
  { specialty: 'Neurologie', consultations: 287, percentage: 5 },
  { specialty: 'Autres', consultations: 504, percentage: 10 },
];

const COUNTRY_BREAKDOWN = [
  { country: 'Sénégal', doctors: 87, consultations: 2847, patients: 2100 },
  { country: 'Côte d\'Ivoire', doctors: 70, consultations: 2400, patients: 1791 },
];

const URGENCY_BREAKDOWN = [
  { level: 'Niveau 1 (Urgence vitale)', count: 47, percentage: 1, color: 'error' },
  { level: 'Niveau 2 (Urgent)', count: 312, percentage: 6, color: 'warn' },
  { level: 'Niveau 3 (Semi-urgent)', count: 1842, percentage: 35, color: 'accent' },
  { level: 'Niveau 4 (Non urgent)', count: 3046, percentage: 58, color: 'ok' },
];

const AI_USAGE = [
  { useCase: 'Pré-triage (IA-01)', usage: 3247, acceptance: 87 },
  { useCase: 'Résumé clinique (IA-02)', usage: 2103, acceptance: 92 },
  { useCase: 'Aide à la décision (IA-03)', usage: 1847, acceptance: 78 },
  { useCase: 'Scores/Dosages (IA-04)', usage: 1523, acceptance: 95 },
  { useCase: 'Pré-lecture images (IA-05)', usage: 892, acceptance: 71 },
  { useCase: 'Dictée (IA-06)', usage: 647, acceptance: 83 },
  { useCase: 'Traduction (IA-07)', usage: 421, acceptance: 89 },
  { useCase: 'Analyse emballage (IA-08)', usage: 234, acceptance: 65 },
];

export default function Impact() {
  return (
    <div className="impact">
      <a href="#main-content" className="skip-link">Aller au contenu principal</a>

      <header className="page-header no-print">
        <div className="container">
          <Link to="/" className="back-link">
            <Icon name="chevron-left" size={20} />
            Accueil
          </Link>
          <h1>Tableau de bord d'impact</h1>
          <p className="page-subtitle">
            Données anonymisées et agrégées, mises à jour en temps réel.
            Transparence totale sur l'activité de la plateforme.
          </p>
        </div>
      </header>

      <main id="main-content" className="container">
        {/* KPIs */}
        <section aria-labelledby="kpis-title">
          <SectionHeader id="kpis-title" title="Indicateurs clés" subtitle="Période : Depuis le lancement (pilote)" />
          <div className="grid-4">
            {IMPACT_KPIS.map((kpi) => (
              <KPICard key={kpi.label} {...kpi} />
            ))}
          </div>
        </section>

        {/* Monthly Trends */}
        <section aria-labelledby="trends-title" style={{ marginTop: 'var(--spacing-12)' }}>
          <SectionHeader id="trends-title" title="Évolution mensuelle" subtitle="Croissance depuis le lancement du pilote" />
          <div className="grid-2">
            <article className="card">
              <CardHeader>
                <h3>Médecins vérifiés & Consultations</h3>
              </CardHeader>
              <CardBody>
                <div className="chart-placeholder" style={{ height: '300px', display: 'flex', alignItems: 'flex-end', gap: '12px', paddingTop: '20px' }}>
                  {MONTHLY_DATA.map((data, i) => (
                    <div key={data.month} className="chart-bar-group" style={{ display: 'flex', flex: 1, flexDirection: 'column', alignItems: 'center', gap: '8px' }}>
                      <div className="chart-bars" style={{ display: 'flex', gap: '4px', height: '200px', alignItems: 'flex-end', width: '100%' }}>
                        <div className="chart-bar" style={{
                          flex: 1,
                          height: `${(data.doctors / 160) * 200}px`,
                          background: 'var(--color-ink)',
                          borderRadius: '4px 4px 0 0',
                          minHeight: '4px',
                          transition: 'height 0.5s ease',
                        }} title={`${data.doctors} médecins`} />
                        <div className="chart-bar" style={{
                          flex: 1,
                          height: `${(data.consultations / 5500) * 200}px`,
                          background: 'var(--color-accent)',
                          borderRadius: '4px 4px 0 0',
                          minHeight: '4px',
                          transition: 'height 0.5s ease',
                        }} title={`${data.consultations} consultations`} />
                      </div>
                      <span className="chart-label" style={{ fontSize: 'var(--text-xs)', color: 'var(--color-ink-muted)' }}>{data.month}</span>
                    </div>
                  ))}
                </div>
                <div className="chart-legend" style={{ display: 'flex', gap: '16px', justifyContent: 'center', marginTop: '12px', fontSize: 'var(--text-sm)' }}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}><span style={{ width: '12px', height: '12px', background: 'var(--color-ink)', borderRadius: '2px' }} /></span> Médecins
                  <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}><span style={{ width: '12px', height: '12px', background: 'var(--color-accent)', borderRadius: '2px' }} /></span> Consultations
                </div>
              </CardBody>
            </article>

            <article className="card">
              <CardHeader>
                <h3>Patients uniques</h3>
              </CardHeader>
              <CardBody>
                <div className="chart-placeholder" style={{ height: '300px', display: 'flex', alignItems: 'flex-end', gap: '12px', paddingTop: '20px' }}>
                  {MONTHLY_DATA.map((data, i) => (
                    <div key={data.month} className="chart-bar-group" style={{ display: 'flex', flex: 1, flexDirection: 'column', alignItems: 'center', gap: '8px' }}>
                      <div className="chart-bar" style={{
                        flex: 1,
                        height: `${(data.patients / 4000) * 200}px`,
                        background: 'var(--color-ok)',
                        borderRadius: '4px 4px 0 0',
                        minHeight: '4px',
                        width: '60%',
                        margin: '0 auto',
                        transition: 'height 0.5s ease',
                      }} title={`${data.patients} patients`} />
                      <span className="chart-label" style={{ fontSize: 'var(--text-xs)', color: 'var(--color-ink-muted)' }}>{data.month}</span>
                    </div>
                  ))}
                </div>
              </CardBody>
            </article>
          </div>
        </section>

        {/* Breakdowns */}
        <section aria-labelledby="breakdown-title" style={{ marginTop: 'var(--spacing-12)' }}>
          <SectionHeader id="breakdown-title" title="Répartition détaillée" />
          <div className="grid-2">
            <article className="card">
              <CardHeader>
                <h3>Par spécialité</h3>
              </CardHeader>
              <CardBody>
                <div className="breakdown-list">
                  {SPECIALTY_BREAKDOWN.map((item) => (
                    <div key={item.specialty} className="breakdown-item">
                      <div className="breakdown-info">
                        <span className="breakdown-name">{item.specialty}</span>
                        <span className="breakdown-count">{item.consultations.toLocaleString()} consultations</span>
                      </div>
                      <div className="breakdown-bar" style={{ width: '100px', height: '8px', background: 'var(--color-line)', borderRadius: '4px', overflow: 'hidden' }}>
                        <div className="breakdown-fill" style={{
                          width: `${item.percentage}%`,
                          height: '100%',
                          background: 'var(--color-ink)',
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
              <CardHeader>
                <h3>Par pays</h3>
              </CardHeader>
              <CardBody>
                <div className="table-container">
                  <table className="table">
                    <thead>
                      <tr>
                        <th>Pays</th>
                        <th>Médecins</th>
                        <th>Consultations</th>
                        <th>Patients</th>
                      </tr>
                    </thead>
                    <tbody>
                      {COUNTRY_BREAKDOWN.map((item) => (
                        <tr key={item.country}>
                          <td><strong>{item.country}</strong></td>
                          <td>{item.doctors}</td>
                          <td>{item.consultations.toLocaleString()}</td>
                          <td>{item.patients.toLocaleString()}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardBody>
            </article>
          </div>

          <div className="grid-2" style={{ marginTop: 'var(--spacing-6)' }}>
            <article className="card">
              <CardHeader>
                <h3>Niveaux d'urgence (pré-triage IA)</h3>
              </CardHeader>
              <CardBody>
                <div className="breakdown-list">
                  {URGENCY_BREAKDOWN.map((item) => (
                    <div key={item.level} className="breakdown-item">
                      <div className="breakdown-info">
                        <span className="breakdown-name">{item.level}</span>
                        <span className="breakdown-count">{item.count.toLocaleString()} cas</span>
                      </div>
                      <div className="breakdown-bar" style={{ width: '100px', height: '8px', background: 'var(--color-line)', borderRadius: '4px', overflow: 'hidden' }}>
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
              <CardHeader>
                <h3>Usage de l'IA (MedGemma 2)</h3>
              </CardHeader>
              <CardBody>
                <div className="table-container">
                  <table className="table">
                    <thead>
                      <tr>
                        <th>Cas d'usage</th>
                        <th>Utilisations</th>
                        <th>Taux acceptation</th>
                      </tr>
                    </thead>
                    <tbody>
                      {AI_USAGE.map((item) => (
                        <tr key={item.useCase}>
                          <td>{item.useCase}</td>
                          <td>{item.usage.toLocaleString()}</td>
                          <td>
                            <div className="acceptance-bar" style={{ width: '100px', height: '6px', background: 'var(--color-line)', borderRadius: '3px', overflow: 'hidden' }}>
                              <div style={{
                                width: `${item.acceptance}%`,
                                height: '100%',
                                background: item.acceptance >= 80 ? 'var(--color-ok)' : item.acceptance >= 70 ? 'var(--color-accent)' : 'var(--color-warn)',
                                borderRadius: '3px',
                              }} />
                            </div>
                            <span style={{ fontSize: 'var(--text-xs)', color: 'var(--color-ink-muted)' }}>{item.acceptance}%</span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardBody >           </article>
          </div>
        </section>

        {/* Transparency */}
        <section aria-labelledby="transparency-title" style={{ marginTop: 'var(--spacing-12)' }}>
          <SectionHeader id="transparency-title" title="Transparence & Gouvernance" />
          <div className="grid-3">
            <article className="card">
              <CardBody>
                <div className="transparency-icon">
                  <Icon name="file-text" size={28} />
                </div>
                <h3>Rapports publics</h3>
                <p>Rapports mensuels d'activité, rapports annuels d'impact, comptes financiers audités. Tous publiés sur <a href="https://github.com/medinafrica/reports" target="_blank" rel="noopener">GitHub</a>.</p>
                <Button variant="ghost" size="sm" style={{ marginTop: 'var(--spacing-3)' }}>
                  <Icon name="download" size={14} />
                  Télécharger le dernier rapport
                </Button>
              </CardBody>
            </article>
            <article className="card">
              <CardBody>
                <div className="transparency-icon">
                  <Icon name="shield-check" size={28} />
                </div>
                <h3>Audit de sécurité</h3>
                <p>Test d'intrusion externe annuel (condition de mise en production). Résultats partagés avec les autorités de santé des pays pilotes.</p>
                <Button variant="ghost" size="sm" style={{ marginTop: 'var(--spacing-3)' }}>
                  <Icon name="external-link" size={14} />
                  Voir le dernier audit
                </Button>
              </CardBody>
            </article>
            <article className="card">
              <CardBody>
                <div className="transparency-icon">
                  <Icon name="users" size={28} />
                </div>
                <h3>Gouvernance associative</h3>
                <p>Association loi 1901, conseil d'administration paritaire (médecins, patients, experts techniques). AG annuelle publique. Statuts et Règlement intérieur accessibles.</p>
                <Button variant="ghost" size="sm" style={{ marginTop: 'var(--spacing-3)' }}>
                  <Icon name="external-link" size={14} />
                  Voir la gouvernance
                </Button>
              </CardBody>
            </article>
          </div>
        </section>

        {/* Data Sources */}
        <section aria-labelledby="sources-title" style={{ marginTop: 'var(--spacing-12)' }}>
          <SectionHeader id="sources-title" title="Sources des données" />
          <div className="card">
            <CardBody>
              <ul className="sources-list">
                <li><strong>Données de plateforme :</strong> Base de données PostgreSQL (tables platform, health, audit) — agrégées et anonymisées côté application avant affichage.</li>
                <li><strong>Données IA :</strong> Logs d'inférence MedGemma 2 (entrées hachées, sorties, décision médecin, version modèle) — évalués par comité médical.</li>
                <li><strong>Données médicaments :</strong> APIs mPedigree/Sproxil/PharmaSecure + registres nationaux + alertes OMS — mises à jour hebdomadaires.</li>
                <li><strong>Données financières :</strong> Comptabilité associative certifiée par expert-comptable — comptes annuels publiés.</li>
              </ul>
              <p className="sources-note">
                <Icon name="info" size={16} />
                Aucune donnée de santé nominative n'est jamais affichée, exportée ou partagée. Seules des statistiques agrégées (minimum 5 individus par cellule) sont publiques.
              </p>
            </CardBody>
          </div>
        </section>
      </main>

      <footer className="page-footer no-print">
        <div className="container">
          <p>Données mises à jour en temps réel · <Link to="/legal/confidentialite">Confidentialité</Link> · <a href="https://github.com/medinafrica/reports" target="_blank" rel="noopener">Dépôt rapports GitHub</a></p>
        </div>
      </footer>
    </div>
  );
}