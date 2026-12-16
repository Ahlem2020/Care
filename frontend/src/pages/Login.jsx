import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { dashboardPath, useAuth } from '../auth';
import { api } from '../api';
import RegistrationPortrait from '../components/RegistrationPortrait';
import { Icon } from '../components/ui';
import doctor from '../assets/teleconsultation.webp';
import family from '../assets/famille.webp';
import './Account.css';

const demos = [
  { role: 'Médecin', email: 'salma@carelink.tn', password: 'doctor123' },
  { role: 'Administration', email: 'admin@carelink.tn', password: 'admin123' },
  { role: 'Patient', email: 'patient@carelink.tn', password: 'patient123' },
];

export function PasswordField({ creating = false }) {
  const [show, setShow] = useState(false);
  return (
    <div className="access-field">
      <label htmlFor="access-password">Mot de passe</label>
      <div className="access-password">
        <input id="access-password" name="password" type={show ? 'text' : 'password'}
          autoComplete={creating ? 'new-password' : 'current-password'} required
          minLength={creating ? 10 : undefined} aria-describedby={creating ? 'password-help' : undefined} />
        <button type="button" aria-label={show ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
          onClick={() => setShow(!show)}><Icon name={show ? 'eye-off' : 'eye'} size={20} /></button>
      </div>
      {creating && <small id="password-help">10 caractères minimum, avec majuscule, minuscule, chiffre et caractère spécial.</small>}
    </div>
  );
}

export default function Login({ register = false }) {
  const [patientName, setPatientName] = useState('');
  const [portrait, setPortrait] = useState({});
  const { login } = useAuth();
  const nav = useNavigate();
  const { state } = useLocation();
  const returnTo = /^\/medecin\/praticien-\d+$/.test(state?.returnTo) ? state.returnTo : null;
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    const form = new FormData(event.currentTarget);
    const email = form.get('email').trim();
    const password = form.get('password');
    setError('');
    setBusy(true);
    try {
      if (register) {
        await api.register({ full_name: form.get('name').trim(), email, password, ...portrait });
      }
      const user = await login(email, password);
      nav((user.role === 'patient' && returnTo) || dashboardPath[user.role] || '/', { replace: true, state: { mode: state?.mode, slot: state?.slot } });
    } catch (err) {
      setError(err instanceof TypeError ? 'Connexion au service impossible. Réessayez.' : err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className={register ? "access-page access-register" : "access-page"}>
      <section className="access-panel">
        <Link className="access-logo" to="/"><Icon name="shield-check" size={27} />Med’in Africa</Link>
        <div className="access-content">
          <h1>{register ? 'Créer mon compte' : 'Bienvenue'}</h1>
          <p>{register ? 'Votre espace patient gratuit sur Med’in Africa.' : 'Connectez-vous à votre espace Med’in Africa.'}</p>
          <form onSubmit={submit} key={register ? 'signup' : 'login'} id="login-form">
            {register && <label className="access-field">Nom complet
              <input name="name" placeholder="Prénom et nom" value={patientName} onChange={e => setPatientName(e.target.value)} autoComplete="name" minLength={2} maxLength={160} required />
            </label>}
            <label className="access-field">Adresse e-mail
              <input type="email" id="login-email" name="email" autoComplete="email" maxLength={160} required placeholder="vous@exemple.com" />
            </label>
            <PasswordField creating={register} />
            {register && <RegistrationPortrait role="patient" name={patientName} value={portrait} onChange={setPortrait} />}
            {register && <p className="access-privacy">Consultez notre <Link to="/legal/confidentialite">politique de confidentialité</Link> avant de créer votre compte.</p>}
            {error && <p className="access-error" role="alert">{error}</p>}
            <button className="access-submit" disabled={busy}>
              {busy ? 'Veuillez patienter…' : register ? 'Créer mon compte' : 'Se connecter'} <Icon name="arrow-right" size={19} />
            </button>
            {!register && import.meta.env.DEV && <details className="access-demos">
              <summary>Comptes de démonstration</summary>
              {demos.map(demo => <button key={demo.email} type="button" disabled={busy} onClick={e => {
                const { email, password } = e.currentTarget.form.elements;
                email.value = demo.email;
                password.value = demo.password;
                setError('');
              }}>{demo.role}</button>)}
            </details>}
          </form>
          <p className="access-switch">
            {register ? 'Déjà inscrit ? ' : 'Nouveau patient ? '}
            <Link state={state} to={register ? '/login' : '/register'}>{register ? 'Se connecter' : 'Créer un compte'}</Link>
          </p>
          <Link className="access-doctor" to="/je-suis-medecin">Médecin bénévole · Préinscription <Icon name="arrow-right" size={16} /></Link>
        </div>
        <Link className="access-back" to="/"><Icon name="arrow-left" size={16} /> Retour à l’accueil</Link>
      </section>
      <aside className={register ? "access-print access-family" : "access-print"}>
        <h2>{register ? 'Votre santé, à portée de main.' : 'Un médecin, où que vous soyez.'}</h2>
        <img src={register ? family : doctor} alt="" />
      </aside>
    </main>
  );
}
