import { useContext, useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../auth';
import { Icon } from '../components/ui';
import { ExamsContext } from '../components/Layout';
import MedGemma from './MedGemma';
import soins from '../assets/soins.webp';
import mural from '../assets/teleconsultation.webp';

function Banner({ title, children }) {
  const { user } = useAuth();
  return <section className={'ws-banner ws-' + user.role}>
    <img alt="" src={user.role === 'patient' ? mural : soins} />
    <div><h2>{title || 'Bonjour, ' + user.full_name}</h2>{children}</div>
  </section>;
}

function Shortcuts({ items }) {
  return <div className="ws-quick">
    {items.map(([to, icon, label]) => <Link key={to} to={to}>
      <Icon name={icon} size={21} />{label}<Icon name="chevron-right" size={16} />
    </Link>)}
  </div>;
}

function Doctor() {
  const { pending, retry } = useContext(ExamsContext);
  const location = useLocation();
  useEffect(() => {
    if (location.hash === '#examens') document.getElementById('examens')?.scrollIntoView();
  }, [location]);
  return <>
    <Banner><p>Retrouvez vos dossiers et préparez vos comptes rendus.</p></Banner>
    <Shortcuts items={[
      ['/patients', 'users', 'Mes patients'], ['/ordonnances', 'pill', 'Ordonnances'], ['/messages', 'chat', 'Messagerie'],
    ]} />
    <div className="ws-columns">
      <MedGemma doctor />
      <section className="ws-card" id="examens">
        <h3><Icon name="stethoscope" size={22} />Examens à suivre {pending ? '· ' + pending.length : ''}</h3>
        {pending === null && <p>Chargement…</p>}
        {pending === false && <p>Liste indisponible. <button className="ws-text" onClick={retry}>Réessayer</button></p>}
        {pending?.length === 0 && <p>Aucun examen en attente.</p>}
        <div className="ws-exams">
          {pending && pending.map(exam => <div key={exam.id}>
            <span><b>{exam.exam_type}</b><small>{exam.specialty}</small></span>
            {exam.status === 'in_progress' ? 'En cours' : 'À faire'}
          </div>)}
        </div>
        <Link className="ws-text" to="/ai">Affecter un examen →</Link>
      </section>
    </div>
  </>;
}

function Administration() {
  const [stats, setStats] = useState(null);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    api.stats().then(data => { if (active) setStats(data); }).catch(() => { if (active) setStats(false); });
    return () => { active = false; };
  }, [attempt]);
  return <>
    <Banner title="Vue d’ensemble">
      <p>Comptes et activité médicale de la plateforme.</p>
      <Link className="ws-primary" to="/admin/users">Gérer les utilisateurs <Icon name="arrow-right" size={17} /></Link>
    </Banner>
    {stats === false && <p role="alert">Indicateurs indisponibles. <button className="ws-text" onClick={() => setAttempt(v => v + 1)}>Réessayer</button></p>}
    {stats === null && <p role="status">Chargement des indicateurs…</p>}
    {stats && <div className="ws-stats">
      {[['Médecins', stats.doctors], ['Candidatures en attente', stats.pending_doctors],
        ['Comptes patients', stats.patient_accounts], ['Pays couverts', stats.countries]].map(([label, value]) =>
        <section className="ws-card" key={label}><strong>{value}</strong>{label}</section>)}
    </div>}
    <div className="ws-columns">
      {stats && <section className="ws-card">
        <h3><Icon name="clipboard" size={21} />Activité médicale</h3>
        <div className="ws-row"><span>Dossiers patients</span><b>{stats.patients}</b></div>
        <div className="ws-row"><span>Examens affectés</span><b>{stats.assigned_exams} / {stats.exams}</b></div>
        {stats.exams > 0 && <progress aria-label="Taux d’affectation" max="100" value={stats.assignment_rate} />}
      </section>}
      <MedGemma />
    </div>
    <Shortcuts items={[
      ['/admin/users', 'users', 'Comptes et rôles'], ['/impact', 'globe', 'Statistiques d’impact'],
    ]} />
  </>;
}

function Patient() {
  const nav = useNavigate();
  return <>
    <Banner>
      <p>Quel médecin recherchez-vous ?</p>
      <form className="ws-search" role="search" onSubmit={event => {
        event.preventDefault();
        const q = event.currentTarget.elements.q.value.trim();
        nav(q ? '/medecins?q=' + encodeURIComponent(q) : '/medecins');
      }}>
        <input name="q" type="search" placeholder="Nom, spécialité ou ville" aria-label="Nom, spécialité ou ville" />
        <button className="ws-primary" aria-label="Rechercher"><Icon name="search" size={20} /></button>
      </form>
      <small>Annuaire de démonstration</small>
    </Banner>
    <Shortcuts items={[
      ['/medecins', 'users', 'Tous les médecins'], ['/comment-ca-marche', 'video', 'Consultation à distance'], ['/blog', 'file-text', 'Blog santé'],
    ]} />
    <div className="ws-columns">
      <section className="ws-card">
        <h3><Icon name="clipboard-check" size={22} />Avant ma consultation</h3>
        {['Je note mes questions.', 'Je prépare mes ordonnances et mes résultats.', 'Je vérifie ma connexion et le son.'].map(item =>
          <label key={item} className="ws-check"><input type="checkbox" />{item}</label>)}
        <small>Cette liste se réinitialise quand vous quittez la page.</small>
      </section>
      <section className="ws-card">
        <h3><Icon name="stethoscope" size={22} />Par spécialité</h3>
        {['Médecine générale', 'Pédiatrie', 'Cardiologie'].map(name => <Link className="ws-row ws-text" key={name} to={'/medecins?specialty=' + encodeURIComponent(name)}>
          {name}<Icon name="arrow-right" size={17} />
        </Link>)}
      </section>
    </div>
  </>;
}

const verificationSteps = {
  pending: ['Candidature reçue', 'Vérification des justificatifs par le pays d’exercice.'],
  interview: ['Entretien en cours', 'Un vérificateur va vous contacter pour un entretien en visio.'],
  rejected: ['Candidature refusée', 'Contactez l’équipe pour connaître les pièces à compléter.'],
};

function Application() {
  const { user } = useAuth();
  const status = user.verification_status || 'pending';
  const [title, detail] = verificationSteps[status] || verificationSteps.pending;
  return <>
    <Banner title={title}><p>{detail}</p></Banner>
    <section className="ws-card">
      <h3>{user.full_name} · {user.specialty}</h3>
      <p>{user.email}</p>
      {status === 'rejected' && user.verification_note && (
        <p role="alert"><strong>Motif :</strong> {user.verification_note}</p>
      )}
      <p>Préparez votre pièce d’identité, votre diplôme et votre attestation d’inscription à l’Ordre. Un vérificateur du pays d’exercice valide chaque candidature avant l’accès aux consultations.</p>
      <p>Les dossiers patients et l’assistant médical restent réservés aux médecins validés.</p>
    </section>
  </>;
}

const dashboards = { admin: Administration, patient: Patient, doctor: Doctor, doctor_pending: Application };

export default function Dashboard() {
  const { user } = useAuth();
  const Home = dashboards[user.role];
  return <div className="ws-dashboard"><Home /></div>;
}
