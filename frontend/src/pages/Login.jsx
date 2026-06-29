import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../auth';
import { Icon } from '../components/ui';

const FEATURES = [
  'Dossiers patients centralisés',
  'Affectation intelligente IA',
  'Messagerie temps réel',
  'Gestion des assurances',
  'OCR documentaire',
  'Ordonnances numériques',
];

export default function Login() {
  const { login } = useAuth();
  const nav = useNavigate();
  const [email, setEmail]       = useState('salma@carelink.tn');
  const [password, setPassword] = useState('doctor123');
  const [err, setErr]           = useState('');
  const [busy, setBusy]         = useState(false);
  const [showPwd, setShowPwd]   = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setErr(''); setBusy(true);
    try {
      const u = await login(email, password);
      nav(u.role === 'admin' ? '/admin' : '/patients');
    } catch (e) {
      setErr(e.message || 'Connexion impossible');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="login">
      {/* Left promo panel */}
      <div className="promo">
        <div className="grid" />
        <div className="inner">
          <div className="login-brand">
            <div className="brand-icon">+</div>
            <div>
              <div className="brand-name">CareLink Santé</div>
              <div className="brand-sub">Marché Tunisie · v1.0</div>
            </div>
          </div>

          <div className="rule" />
          <h1>
            Coordination des soins,<br />
            <span>en un seul espace.</span>
          </h1>
          <p>
            Dossiers patients, affectation intelligente des cas,
            messagerie temps réel entre médecins et gestion des
            assurances — pensé pour la Tunisie.
          </p>

          <div className="feat-pills">
            {FEATURES.map((f) => (
              <span className="feat-pill" key={f}>
                <span className="fp-dot" />
                {f}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Right form panel */}
      <div className="form-side">
        <div className="box">
          <div className="login-header">
            <h2>Bienvenue</h2>
            <div className="sub">Connectez-vous à votre espace médical.</div>
          </div>

          <div className="login-card">
            {err && <div className="err">{err}</div>}

            <form onSubmit={submit}>
              <div className="field">
                <label>Adresse e-mail</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="vous@clinique.tn"
                  required
                  autoComplete="email"
                />
              </div>

              <div className="field" style={{ position: 'relative' }}>
                <label>Mot de passe</label>
                <input
                  type={showPwd ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  autoComplete="current-password"
                  style={{ paddingRight: 42 }}
                />
                <button
                  type="button"
                  onClick={() => setShowPwd(!showPwd)}
                  style={{
                    position: 'absolute', right: 12, top: 30,
                    color: 'var(--muted-2)', padding: 2,
                  }}
                >
                  <Icon name="eye" size={16} />
                </button>
              </div>

              <button
                className="btn"
                style={{ width: '100%', justifyContent: 'center', marginTop: 4, padding: '11px 16px' }}
                disabled={busy}
              >
                {busy ? 'Connexion…' : 'Se connecter'}
              </button>
            </form>
          </div>

          <div className="demo">
            <b style={{ color: 'var(--ink-2)' }}>Comptes de démonstration</b><br />
            Médecin&nbsp;&nbsp;: salma@carelink.tn / doctor123<br />
            Admin&nbsp;&nbsp;&nbsp;&nbsp;: admin@carelink.tn / admin123
          </div>
        </div>
      </div>
    </div>
  );
}
