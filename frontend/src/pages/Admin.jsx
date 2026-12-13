import { useCallback, useEffect, useState, useRef } from 'react';
import { api } from '../api';
import { Icon, Avatar, StatusChip } from '../components/ui';
import { useToast } from '../components/Toast';

/* ─── Dashboard ─────────────────────────────────── */
export function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [statsError, setStatsError] = useState(false);
  const loadStats = useCallback(async () => {
    setLoading(true);
    setStatsError(false);
    try {
      setStats(await api.stats());
    } catch {
      setStatsError(true);
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => { loadStats(); }, [loadStats]);
  const s = stats || {};

  return (
    <div className="admin-dashboard" aria-busy={loading}>
      {statsError && (
        <div className="admin-dashboard-error" role="alert">
          <span>Les indicateurs n’ont pas pu être chargés.</span>
          <button type="button" className="btn gh sm" onClick={loadStats}>Réessayer</button>
        </div>
      )}
      <div className="kpis">
        <Kpi
          icon="users" lab="Médecins actifs" val={loading ? '…' : s.doctors ?? '—'} trd="praticiens inscrits"
          color="var(--color-accent-strong)" bg="var(--color-accent-soft)"
        />
        <Kpi
          icon="user" lab="Patients suivis" val={loading ? '…' : s.patients ?? '—'} trd="dossiers actifs"
          color="var(--color-ok)" bg="var(--color-ok-bg)"
        />
        <Kpi
          icon="spark" lab="Taux d'affectation"
          val={loading ? '…' : s.assignment_rate != null ? s.assignment_rate + ' %' : '—'} trd="examens assignés par IA"
          color="var(--color-ink-soft)" bg="var(--color-ground-alt)"
        />
        <Kpi
          icon="card" lab="Abonnements actifs" val={loading ? '…' : s.active_subscriptions ?? '—'} trd="en cours"
          color="var(--color-warn)" bg="var(--color-warn-bg)"
        />
      </div>

      <div className="grid2">
        <div className="card">
          <div className="ch">
            <Icon name="calendar" size={16} style={{ color: 'var(--color-ink-muted)' }} />
            <h3>Examens</h3>
          </div>
          <div className="cb">
            <p style={{ fontSize: 13, color: 'var(--color-ink-muted)', padding: '6px 0' }}>
              {loading
                ? 'Chargement des indicateurs…'
                : statsError
                  ? 'Les examens sont momentanément indisponibles.'
                  : s.exams != null
                ? `${s.exams} examen(s) enregistré(s) dans la plateforme.`
                : 'Aucun examen enregistré.'}
            </p>
          </div>
        </div>

        <div className="card">
          <div className="ch">
            <Icon name="shield" size={16} style={{ color: 'var(--color-ink-muted)' }} />
            <h3>Statut des intégrations</h3>
          </div>
          <div className="cb">
            <Integ chip="c-act"  name="CNAM — référentiel"  note="connecté" />
            <Integ chip="c-ok"   name="Moteur OCR"          note="actif" />
            <Integ chip="c-ok"   name="Affectation IA"      note="règles actives" />
            <Integ chip="c-off"  name="Réseau labo / radio" note="V2 — à venir" />
          </div>
        </div>
      </div>
    </div>
  );
}

const Kpi = ({ icon, lab, val, trd, color, bg }) => (
  <div className="kpi" style={{ '--kpi-accent': color, '--kpi-accent-bg': bg }}>
    <div className="ic-badge"><Icon name={icon} size={18} /></div>
    <div className="lab">{lab}</div>
    <div className="val">{val}</div>
    <div className="trd">{trd}</div>
  </div>
);

const Integ = ({ chip, name, note }) => (
  <div className="integ-row">
    <span className={`chip ${chip}`}><span className="sd" /></span>
    <span style={{ flex: 1, fontSize: 13, fontWeight: 500, color: 'var(--color-ink-soft)' }}>{name}</span>
    <span className="sp2">{note}</span>
  </div>
);

/* ─── Subscribers ────────────────────────────────── */
export function Subscribers() {
  const [rows, setRows] = useState([]);
  useEffect(() => { api.subscriptions().then(setRows).catch(() => {}); }, []);

  return (
    <>
      <div className="secthead"><h2>Abonnés</h2></div>
      <div className="card">
        <div className="cb">
          <table>
            <thead>
              <tr>
                <th>Cabinet / Médecin</th>
                <th>Formule</th>
                <th>Sièges</th>
                <th>Échéance</th>
                <th>Statut</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td>
                    <div className="nm">
                      <Avatar name={r.name} />
                      <div><b>{r.name}</b></div>
                    </div>
                  </td>
                  <td>{r.plan}</td>
                  <td>{r.seats}</td>
                  <td>{r.renews_on || '—'}</td>
                  <td><StatusChip value={r.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
          {rows.length === 0 && <p className="empty">Aucun abonné.</p>}
        </div>
      </div>
    </>
  );
}

/* ─── Users ──────────────────────────────────────── */
export function Users() {
  const [rows, setRows] = useState([]);
  const [open, setOpen] = useState(false);
  const toast = useToast();
  const load = () => api.users().then(setRows).catch(() => {});
  useEffect(() => { load(); }, []);

  return (
    <>
      <div className="secthead">
        <h2>Utilisateurs</h2>
        <button className="btn sm" onClick={() => setOpen(true)}>
          <Icon name="plus" size={15} />Nouveau compte
        </button>
      </div>
      <div className="card">
        <div className="cb">
          <table>
            <thead>
              <tr>
                <th>Utilisateur</th>
                <th>Rôle</th>
                <th>Spécialité</th>
                <th>Statut</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((u) => (
                <tr key={u.id}>
                  <td>
                    <div className="nm">
                      <Avatar name={u.full_name} />
                      <div>
                        <b>{u.full_name}</b>
                        <small>{u.email}</small>
                      </div>
                    </div>
                  </td>
                  <td>{u.role === 'admin' ? 'Administrateur' : 'Médecin'}</td>
                  <td>{u.specialty || '—'}</td>
                  <td>
                    {u.is_active
                      ? <StatusChip value="active" />
                      : <StatusChip value="expired" label="Inactif" />}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {rows.length === 0 && <p className="empty">Aucun utilisateur.</p>}
        </div>
      </div>
      {open && (
        <CreateUserModal
          onClose={() => setOpen(false)}
          onSaved={() => { setOpen(false); load(); toast('Compte créé avec succès.'); }}
          onError={(msg) => toast(msg, 'error')}
        />
      )}
    </>
  );
}

function CreateUserModal({ onClose, onSaved, onError }) {
  const [f, setF] = useState({ full_name: '', email: '', password: '', role: 'doctor', specialty: '' });
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const save = async () => {
    setBusy(true);
    try { await api.createUser(f); onSaved(); }
    catch (e) { onError(e.message); }
    finally { setBusy(false); }
  };
  return (
    <div className="modal-bg" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <h3>Nouveau compte</h3>
        <div className="row2">
          <div className="field"><label>Nom complet</label><input value={f.full_name} onChange={set('full_name')} /></div>
          <div className="field"><label>Email</label><input type="email" value={f.email} onChange={set('email')} /></div>
        </div>
        <div className="row2">
          <div className="field"><label>Mot de passe</label><input type="password" value={f.password} onChange={set('password')} /></div>
          <div className="field">
            <label>Rôle</label>
            <select value={f.role} onChange={set('role')}>
              <option value="doctor">Médecin</option>
              <option value="admin">Administrateur</option>
            </select>
          </div>
        </div>
        {f.role === 'doctor' && (
          <div className="field"><label>Spécialité</label><input value={f.specialty} onChange={set('specialty')} placeholder="Cardiologie, Neurologie…" /></div>
        )}
        <div className="modal-actions">
          <button className="btn gh" onClick={onClose}>Annuler</button>
          <button className="btn" disabled={busy || !f.full_name || !f.email || !f.password} onClick={save}>
            {busy ? 'Création…' : 'Créer le compte'}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ─── Insurance ──────────────────────────────────── */
export function Insurance() {
  const [companies, setCompanies] = useState([]);
  const [docs, setDocs] = useState({});
  const fileRefs = useRef({});

  const load = () =>
    api.insurance().then(async (cs) => {
      setCompanies(cs);
      const d = {};
      for (const c of cs) d[c.id] = await api.insuranceDocs(c.id);
      setDocs(d);
    }).catch(() => {});

  useEffect(() => { load(); }, []);

  const logoColor = (regime) =>
    regime === 'public'
      ? 'var(--color-ink)'
      : 'var(--color-ok)';

  return (
    <>
      <div className="secthead"><h2>Assurances (Tunisie)</h2></div>
      <div className="insgrid">
        {companies.map((c) => (
          <div className="insc" key={c.id}>
            <div className="top2">
              <div className="lg" style={{ background: logoColor(c.regime) }}>
                {c.name.slice(0, 2).toUpperCase()}
              </div>
              <div>
                <div style={{ fontWeight: 700, fontSize: 13.5, color: 'var(--color-ink))' }}>{c.name}</div>
                <div style={{ fontSize: 11, color: 'var(--color-ink-muted))', marginTop: 2 }}>
                  {c.regime === 'public' ? 'Régime public' : 'Régime privé'}
                </div>
              </div>
            </div>

            <div
              className="upz"
              onClick={() => fileRefs.current[c.id]?.click()}
            >
              <Icon name="up" size={20} />
              <br />
              Téléverser · <b>spécialité / cas</b>
            </div>
            <input
              type="file"
              hidden
              ref={(el) => (fileRefs.current[c.id] = el)}
            />

            <div style={{ marginTop: 10 }}>
              {(docs[c.id] || []).map((d) => (
                <div className="filerow" key={d.id}>
                  <span className="ext">PDF</span>
                  <span style={{ flex: 1, fontSize: 12.5, color: 'var(--color-ink-soft))' }}>{d.filename}</span>
                  <span className="sp2">{d.specialty || d.case_type || 'tous'}</span>
                </div>
              ))}
              {(docs[c.id] || []).length === 0 && (
                <p className="empty" style={{ marginTop: 6 }}>Aucun document.</p>
              )}
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
