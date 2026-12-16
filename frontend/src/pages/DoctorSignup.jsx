import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api';
import { dashboardPath, useAuth } from '../auth';
import RegistrationPortrait from '../components/RegistrationPortrait';
import { Icon } from '../components/ui';
import { PasswordField } from './Login';
import doctor from '../assets/teleconsultation.webp';
import './Account.css';

const SPECIALTIES = [
  'Médecine générale', 'Cardiologie', 'Pédiatrie', 'Gynécologie-Obstétrique',
  'Dermatologie', 'Neurologie', 'Psychiatrie', 'Ophtalmologie',
  'ORL', 'Pneumologie', 'Gastro-entérologie', 'Néphrologie',
  'Endocrinologie', 'Rhumatologie', 'Maladies infectieuses', 'Médecine tropicale',
];

const steps = ['Identité', 'Spécialité', 'Justificatifs', 'Confirmation'];
const documents = ['Pièce d’identité', 'Diplôme de médecine', 'Attestation d’inscription à l’Ordre'];

export default function DoctorSignup() {
  const [preferences, setPreferences] = useState({});
  const [step, setStep] = useState(0);
  const [form, setForm] = useState({ name: '', email: '', specialty: '', ready: [] });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  function changeStep(index) {
    setStep(index);
    setError('');
    window.scrollTo(0, 0);
  }

  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    if (step < steps.length - 1) {
      changeStep(step + 1);
      return;
    }
    const password = event.currentTarget.elements.password.value;
    setBusy(true);
    setError('');
    try {
      await api.register({
        account: 'applicant',
        ...form.portrait,
        email: form.email.trim(),
        full_name: form.name.trim(),
        specialty: form.specialty,
        password,
      });
      const user = await login(form.email.trim(), password);
      navigate(dashboardPath[user.role], { replace: true });
    } catch (err) {
      setError(err instanceof TypeError ? 'Service indisponible. Réessayez.' : err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="access-page application-page">
      <section className="access-panel">
        <Link className="access-logo" to="/"><Icon name="shield-check" size={27} />Med’in Africa</Link>
        <div className="access-content">
          <h1>Devenir médecin bénévole</h1>
          <p>Créez votre compte de candidature. L’accès aux soins nécessite une validation professionnelle.</p>
          <ol className="application-progress" aria-label="Préinscription">
            {steps.map((label, index) => (
              <li key={label} aria-current={step === index ? 'step' : undefined} className={index <= step ? 'reached' : ''}>{label}</li>
            ))}
          </ol>
          <form key={step} onSubmit={submit}>
            <h2>Étape {step + 1} sur 4 · {steps[step]}</h2>
            {step === 0 && <>
              <label className="access-field">Nom complet
                <input autoComplete="name" required minLength={2} maxLength={160} value={form.name}
                  onChange={e => setForm({ ...form, name: e.target.value })} />
              </label>
              <label className="access-field">Adresse e-mail professionnelle
                <input type="email" autoComplete="email" maxLength={160} required value={form.email}
                  onChange={e => setForm({ ...form, email: e.target.value })} />
              </label>
            </>}
            {step === 1 && <label className="access-field">Spécialité principale
              <select required value={form.specialty} onChange={e => setForm({ ...form, specialty: e.target.value })}>
                <option value="">Choisissez une spécialité</option>
                {SPECIALTIES.map(item => <option key={item}>{item}</option>)}
              </select>
            </label>}
            {step === 2 && <>
              <p>Préparez ces pièces pour la vérification. Cette liste facultative reste sur votre appareil. Le dépôt de fichiers sera ouvert ultérieurement.</p>
              {documents.map(item => <label className="application-check" key={item}>
                <input type="checkbox" checked={form.ready.includes(item)}
                  onChange={e => setForm({ ...form, ready: e.target.checked ? [...form.ready, item] : form.ready.filter(name => name !== item) })} />
                {item}
              </label>)}
            </>}
            {step === 3 && <>
              <div className="application-review">
                <strong>{form.name}</strong><span>{form.email}</span><span>{form.specialty}</span>
                <button type="button" disabled={busy} onClick={() => changeStep(0)}>Modifier</button>
              </div>
              <RegistrationPortrait role="doctor" preferences={preferences} onPreferencesChange={setPreferences} name={form.name} value={form.portrait} onChange={portrait => setForm({ ...form, portrait })} />
              <PasswordField creating />
              <label className="application-check"><input type="checkbox" required />
                <span>J’accepte les <Link to="/legal/cgu" target="_blank">conditions d’utilisation</Link> et la <Link to="/legal/charte-ia" target="_blank">charte IA</Link>.</span>
              </label>
            </>}
            {error && <p className="access-error" role="alert">{error}</p>}
            <div className="access-actions">
              {step > 0 && <button type="button" disabled={busy} onClick={() => changeStep(step - 1)}>Précédent</button>}
              <button className="access-submit" disabled={busy}>
                {busy ? 'Création…' : step === 3 ? 'Créer mon compte' : 'Continuer'} <Icon name="arrow-right" size={18} />
              </button>
            </div>
          </form>
          <p className="access-switch">Déjà inscrit ? <Link to="/login">Se connecter</Link></p>
        </div>
        <Link className="access-back" to="/"><Icon name="arrow-left" size={16} /> Retour à l’accueil</Link>
      </section>
      <aside className="access-print">
        <h2>Du temps pour vos patients.</h2>
        <img src={doctor} alt="" />
      </aside>
    </main>
  );
}
