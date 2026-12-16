import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { Icon } from '../components/ui';
import soins from '../assets/soins.webp';
import './Impact.css';

const nf = (n) => n.toLocaleString('fr-FR');

/* ── Données de démonstration du pilote (inchangées, affichées comme telles) ── */
const DEMO_KPIS = [
  { label: 'Médecins vérifiés', value: '157', trend: '+12 ce mois', icon: 'user-check' },
  { label: 'Consultations réalisées', value: '5 247', trend: '+342 ce mois', icon: 'stethoscope' },
  { label: 'Patients uniques', value: '3 891', trend: '+287 ce mois', icon: 'users' },
  { label: 'Pays actifs', value: '2', trend: 'Sénégal, Côte d’Ivoire', icon: 'globe' },
  { label: 'Médicaments vérifiés', value: '12 847', trend: '+1 203 ce mois', icon: 'pill' },
  { label: 'Signalements transmis', value: '23', trend: '5 ce mois', icon: 'alert-triangle' },
  { label: 'Heures de bénévolat', value: '1 847 h', trend: '+156 h ce mois', icon: 'clock' },
  { label: 'Taux de satisfaction', value: '96 %', trend: 'Stable', icon: 'star' },
];

const MONTHLY_DATA = [
  { month: 'Juil', doctors: 120, consultations: 3200, patients: 2100 },
  { month: 'Août', doctors: 135, consultations: 3800, patients: 2500 },
  { month: 'Sep', doctors: 142, consultations: 4100, patients: 2800 },
  { month: 'Oct', doctors: 148, consultations: 4500, patients: 3100 },
  { month: 'Nov', doctors: 152, consultations: 4900, patients: 3500 },
  { month: 'Déc', doctors: 157, consultations: 5247, patients: 3891 },
];
const MONTHLY_MAX = { doctors: 160, consultations: 5500, patients: 4000 };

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
  { country: 'Côte d’Ivoire', doctors: 70, consultations: 2400, patients: 1791 },
];

const URGENCY_BREAKDOWN = [
  { level: 'Niveau 1 (Urgence vitale)', count: 47, percentage: 1, kind: 'error' },
  { level: 'Niveau 2 (Urgent)', count: 312, percentage: 6, kind: 'warn' },
  { level: 'Niveau 3 (Semi-urgent)', count: 1842, percentage: 35, kind: 'amber' },
  { level: 'Niveau 4 (Non urgent)', count: 3046, percentage: 58, kind: 'mint' },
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

/* ── Composants ────────────────────────────────────────────────────────── */

function SectionTitle({ id, title, subtitle, children }) {
  return (
    <div className="impact-secthead">
      <div>
        <h2 id={id}>{title}</h2>
        {subtitle && <p>{subtitle}</p>}
      </div>
      {children}
    </div>
  );
}

/** Indicateurs réels de la plateforme (GET /api/admin/stats, admin uniquement). */
function LiveStats() {
  const [stats, setStats] = useState(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    setFailed(false);
    api.stats()
      .then((data) => { if (active) setStats(data); })
      .catch(() => { if (active) setFailed(true); });
    return () => { active = false; };
  }, [attempt]);

  if (failed) {
    return (
      <p role="alert" className="impact-live-msg">
        Indicateurs en direct indisponibles.{' '}
        <button type="button" className="ws-text" onClick={() => setAttempt((v) => v + 1)}>Réessayer</button>
      </p>
    );
  }
  if (!stats) {
    return <p role="status" className="impact-live-msg">Chargement des indicateurs en direct…</p>;
  }
  const cards = [
    ['Médecins vérifiés', stats.verified_doctors ?? stats.doctors, `${stats.pending_doctors} candidature(s) en attente`],
    ['Dossiers patients', stats.patients, `${stats.assigned_exams} examen(s) affecté(s) sur ${stats.exams}`],
    ['Comptes patients', stats.patient_accounts, 'Comptes créés sur la plateforme'],
    ['Pays couverts', stats.countries, `Taux d’affectation : ${stats.assignment_rate} %`],
  ];
  return (
    <div className="ws-stats">
      {cards.map(([label, value, sub]) => (
        <section className="ws-card impact-live-card" key={label}>
          <strong>{nf(value)}</strong>
          {label}
          <small>{sub}</small>
        </section>
      ))}
    </div>
  );
}

/** Groupe de barres mensuelles. `series` : [{ key, label, className, max, format }] */
function MonthlyChart({ data, series, single = false }) {
  return (
    <div className="impact-chart">
      {data.map((row) => (
        <div
          key={row.month}
          className="impact-chart-col"
          role="img"
          aria-label={`${row.month} : ${series.map((s) => `${nf(row[s.key])} ${s.label.toLowerCase()}`).join(', ')}`}
        >
          <div className={`impact-bars${single ? ' is-single' : ''}`}>
            {series.map((s) => (
              <div
                key={s.key}
                className={`impact-bar ${s.className}`}
                style={{ height: `${Math.max(2, Math.round((row[s.key] / s.max) * 100))}%` }}
                title={`${s.label} : ${s.format(row[s.key])}`}
              />
            ))}
          </div>
          <span className="impact-chart-label">{row.month}</span>
        </div>
      ))}
    </div>
  );
}

function BreakdownRow({ name, detail, percentage, fillClass }) {
  return (
    <div className="impact-break-row">
      <span className="impact-break-info">
        <b>{name}</b>
        <small>{detail}</small>
      </span>
      <span className="impact-track" aria-hidden="true">
        <span className={`impact-fill ${fillClass}`} style={{ width: `${percentage}%` }} />
      </span>
      <span className="impact-break-pct">{percentage} %</span>
    </div>
  );
}

function Acceptance({ value }) {
  const kind = value >= 80 ? 'is-mint' : value >= 70 ? 'is-amber' : 'is-warn';
  return (
    <span className="impact-acceptance">
      <span className="impact-track is-sm" aria-hidden="true">
        <span className={`impact-fill ${kind}`} style={{ width: `${value}%` }} />
      </span>
      {value} %
    </span>
  );
}

/* ── Page (rendue dans le Layout workspace, réservée aux administrateurs) ── */

export default function Impact() {
  const [months, setMonths] = useState(6);
  const monthly = MONTHLY_DATA.slice(-months);

  return (
    <div className="impact-page ws-dashboard">
      {/* Bannière workspace (même vocabulaire que le tableau de bord admin) */}
      <section className="ws-banner ws-admin impact-banner">
        <img alt="" src={soins} />
        <div>
          <h2>Statistiques d’impact</h2>
          <p>Activité de la plateforme : comptes, consultations, répartition par pays et usage de l’assistant IA.</p>
          <div className="impact-banner-actions no-print">
            <button type="button" className="ws-primary" onClick={() => window.print()}>
              <Icon name="print" size={17} /> Imprimer le rapport
            </button>
            <Link className="impact-ghost" to="/admin/users">
              Gérer les utilisateurs <Icon name="arrow-right" size={16} />
            </Link>
          </div>
          <p className="impact-banner-note">
            <Icon name="info" size={15} />
            <span>Première rangée : données réelles de la plateforme. Sections détaillées : données de démonstration du pilote.</span>
          </p>
        </div>
      </section>

      {/* Indicateurs en direct */}
      <section aria-labelledby="impact-live-title">
        <SectionTitle id="impact-live-title" title="En direct" subtitle="Calculés depuis les comptes et dossiers de la plateforme" />
        <LiveStats />
      </section>

      {/* Indicateurs clés de démonstration */}
      <section aria-labelledby="kpis-title">
        <SectionTitle id="kpis-title" title="Indicateurs clés" subtitle="Exemple de bilan du pilote (démonstration)" />
        <div className="impact-kpis">
          {DEMO_KPIS.map((kpi) => (
            <section className="ws-card impact-kpi" key={kpi.label}>
              <span className="impact-kpi-icon"><Icon name={kpi.icon} size={20} /></span>
              <span className="impact-kpi-label">{kpi.label}</span>
              <span className="impact-kpi-value">{kpi.value}</span>
              <span className="impact-kpi-trend">{kpi.trend}</span>
            </section>
          ))}
        </div>
      </section>

      {/* Évolution mensuelle */}
      <section aria-labelledby="trends-title">
        <SectionTitle id="trends-title" title="Évolution mensuelle" subtitle="Croissance depuis le lancement du pilote (démonstration)">
          <div className="impact-period no-print" role="group" aria-label="Période affichée">
            {[3, 6].map((n) => (
              <button
                key={n}
                type="button"
                aria-pressed={months === n}
                onClick={() => setMonths(n)}
              >
                {n} mois
              </button>
            ))}
          </div>
        </SectionTitle>
        <div className="impact-charts">
          <section className="ws-card impact-card">
            <h3>Médecins vérifiés &amp; consultations</h3>
            <MonthlyChart
              data={monthly}
              series={[
                { key: 'doctors', label: 'Médecins vérifiés', className: 'is-doctors', max: MONTHLY_MAX.doctors, format: nf },
                { key: 'consultations', label: 'Consultations', className: 'is-consultations', max: MONTHLY_MAX.consultations, format: nf },
              ]}
            />
            <div className="impact-legend">
              <span><span className="impact-swatch is-doctors" aria-hidden="true" />Médecins vérifiés</span>
              <span><span className="impact-swatch is-consultations" aria-hidden="true" />Consultations</span>
            </div>
          </section>
          <section className="ws-card impact-card">
            <h3>Patients uniques</h3>
            <MonthlyChart
              data={monthly}
              single
              series={[
                { key: 'patients', label: 'Patients uniques', className: 'is-patients', max: MONTHLY_MAX.patients, format: nf },
              ]}
            />
            <div className="impact-legend">
              <span><span className="impact-swatch is-patients" aria-hidden="true" />Patients uniques</span>
            </div>
          </section>
        </div>
      </section>

      {/* Répartition détaillée */}
      <section aria-labelledby="breakdown-title">
        <SectionTitle id="breakdown-title" title="Répartition détaillée" subtitle="Données de démonstration du pilote" />
        <div className="impact-charts">
          <section className="ws-card impact-card">
            <h3>Par spécialité</h3>
            <div>
              {SPECIALTY_BREAKDOWN.map((item) => (
                <BreakdownRow
                  key={item.specialty}
                  name={item.specialty}
                  detail={`${nf(item.consultations)} consultations`}
                  percentage={item.percentage}
                  fillClass="is-green"
                />
              ))}
            </div>
          </section>
          <section className="ws-card impact-card">
            <h3>Par pays</h3>
            <div className="impact-table-wrap">
              <table className="impact-table">
                <thead>
                  <tr><th scope="col">Pays</th><th scope="col">Médecins</th><th scope="col">Consultations</th><th scope="col">Patients</th></tr>
                </thead>
                <tbody>
                  {COUNTRY_BREAKDOWN.map((item) => (
                    <tr key={item.country}>
                      <td><b>{item.country}</b></td>
                      <td>{item.doctors}</td>
                      <td>{nf(item.consultations)}</td>
                      <td>{nf(item.patients)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
          <section className="ws-card impact-card">
            <h3>Niveaux d’urgence (pré-triage IA)</h3>
            <div>
              {URGENCY_BREAKDOWN.map((item) => (
                <BreakdownRow
                  key={item.level}
                  name={item.level}
                  detail={`${nf(item.count)} cas`}
                  percentage={item.percentage}
                  fillClass={`is-${item.kind}`}
                />
              ))}
            </div>
          </section>
          <section className="ws-card impact-card">
            <h3>Usage de l’IA (MedGemma 2)</h3>
            <div className="impact-table-wrap">
              <table className="impact-table">
                <thead>
                  <tr><th scope="col">Cas d’usage</th><th scope="col">Utilisations</th><th scope="col">Acceptation</th></tr>
                </thead>
                <tbody>
                  {AI_USAGE.map((item) => (
                    <tr key={item.useCase}>
                      <td>{item.useCase}</td>
                      <td>{nf(item.usage)}</td>
                      <td><Acceptance value={item.acceptance} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      </section>

      {/* Transparence & sources */}
      <section aria-labelledby="transparency-title">
        <SectionTitle id="transparency-title" title="Transparence & gouvernance" />
        <div className="impact-transparency">
          <section className="ws-card impact-card">
            <span className="impact-kpi-icon"><Icon name="file-text" size={20} /></span>
            <h3>Rapports publics</h3>
            <p>Rapports mensuels d’activité, rapports annuels d’impact, comptes financiers audités. Tous publiés sur <a href="https://github.com/medinafrica/reports" target="_blank" rel="noopener noreferrer">GitHub</a>.</p>
          </section>
          <section className="ws-card impact-card">
            <span className="impact-kpi-icon"><Icon name="shield-check" size={20} /></span>
            <h3>Audit de sécurité</h3>
            <p>Test d’intrusion externe annuel (condition de mise en production). Résultats partagés avec les autorités de santé des pays pilotes.</p>
          </section>
          <section className="ws-card impact-card">
            <span className="impact-kpi-icon"><Icon name="users" size={20} /></span>
            <h3>Gouvernance associative</h3>
            <p>Association loi 1901, conseil d’administration paritaire (médecins, patients, experts techniques). AG annuelle publique. Statuts et règlement intérieur accessibles.</p>
          </section>
        </div>
        <section className="ws-card impact-card impact-sources-card">
          <h3>Sources des données</h3>
          <ul className="impact-sources">
            <li><strong>Données de plateforme :</strong> base de données PostgreSQL (tables platform, health, audit) — agrégées et anonymisées côté application avant affichage.</li>
            <li><strong>Données IA :</strong> logs d’inférence MedGemma 2 (entrées hachées, sorties, décision médecin, version modèle) — évalués par comité médical.</li>
            <li><strong>Données médicaments :</strong> APIs mPedigree/Sproxil/PharmaSecure + registres nationaux + alertes OMS — mises à jour hebdomadaires.</li>
            <li><strong>Données financières :</strong> comptabilité associative certifiée par expert-comptable — comptes annuels publiés.</li>
          </ul>
          <p className="impact-note">
            <Icon name="info" size={16} />
            <span>Aucune donnée de santé nominative n’est jamais affichée, exportée ou partagée. Seules des statistiques agrégées (minimum 5 individus par cellule) sont publiques.</span>
          </p>
        </section>
      </section>
    </div>
  );
}
