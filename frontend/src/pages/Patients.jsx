import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api';
import { Icon, Avatar, StatusChip } from '../components/ui';
import { useToast } from '../components/Toast';

const age = (d) => (d ? Math.floor((Date.now() - new Date(d)) / 3.15576e10) : null);

export default function Patients() {
  const [rows, setRows]     = useState([]);
  const [search, setSearch] = useState('');
  const [open, setOpen]     = useState(false);
  const [loading, setLoading] = useState(true);
  const nav = useNavigate();
  const toast = useToast();

  const load = () => {
    setLoading(true);
    api.patients().then((r) => { setRows(r); setLoading(false); }).catch(() => setLoading(false));
  };
  useEffect(() => { load(); }, []);

  const filtered = rows.filter((p) => {
    const q = search.toLowerCase();
    return !q ||
      `${p.first_name} ${p.last_name}`.toLowerCase().includes(q) ||
      (p.condition || '').toLowerCase().includes(q);
  });

  return (
    <>
      <div className="secthead">
        <h2>Mes patients</h2>
        <div className="search-bar" style={{ marginLeft: 'auto', marginRight: 12 }}>
          <span className="s-icon"><Icon name="search" size={15} /></span>
          <input
            placeholder="Rechercher un patient…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <button className="btn sm" onClick={() => setOpen(true)}>
          <Icon name="plus" size={15} />Nouveau patient
        </button>
      </div>

      <div className="card">
        <div className="cb">
          {loading ? (
            <div style={{ padding: '8px 0' }}>
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="skel-row">
                  <div className="skel skel-circle" style={{ width: 34, height: 34 }} />
                  <div style={{ flex: 1 }}>
                    <div className="skel skel-block" style={{ width: '40%', height: 13, marginBottom: 6 }} />
                    <div className="skel skel-block" style={{ width: '25%', height: 10 }} />
                  </div>
                  <div className="skel skel-block" style={{ width: 60, height: 22, borderRadius: 20 }} />
                </div>
              ))}
            </div>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Patient</th>
                  <th>Âge</th>
                  <th>Motif / maladie</th>
                  <th>Régime</th>
                  <th>Statut</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((p) => (
                  <tr
                    key={p.id}
                    className="clickable"
                    onClick={() => nav(`/patients/${p.id}`)}
                  >
                    <td>
                      <div className="nm">
                        <Avatar name={`${p.first_name} ${p.last_name}`} size={34} />
                        <div>
                          <b>{p.first_name} {p.last_name}</b>
                          <small>{p.sex || '—'} · {p.birth_date || '—'}</small>
                        </div>
                      </div>
                    </td>
                    <td>{age(p.birth_date) != null ? `${age(p.birth_date)} ans` : '—'}</td>
                    <td style={{ maxWidth: 200 }}>
                      <span style={{ color: 'var(--color-ink-soft))' }}>{p.condition || '—'}</span>
                    </td>
                    <td>
                      {p.insurance_regime
                        ? <span className="chip c-act" style={{ fontSize: 11 }}><span className="sd" />{p.insurance_regime}</span>
                        : <span style={{ color: 'var(--color-ink-muted))', fontSize: 12 }}>—</span>}
                    </td>
                    <td><StatusChip value={p.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          {!loading && filtered.length === 0 && (
            <p className="empty" style={{ textAlign: 'center', padding: '28px 0' }}>
              {search ? 'Aucun résultat pour cette recherche.' : 'Aucun patient pour l\'instant.'}
            </p>
          )}
        </div>
      </div>

      {open && (
        <CreatePatient
          onClose={() => setOpen(false)}
          onSaved={() => { setOpen(false); load(); toast('Patient créé avec succès.'); }}
        />
      )}
    </>
  );
}

function CreatePatient({ onClose, onSaved }) {
  const [f, setF] = useState({
    first_name: '', last_name: '', birth_date: '',
    sex: 'F', condition: '', insurance_regime: '',
  });
  const [busy, setBusy] = useState(false);
  const [err, setErr]   = useState('');
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const save = async () => {
    setBusy(true);
    setErr('');
    try {
      await api.createPatient({ ...f, birth_date: f.birth_date || null });
      onSaved();
    } catch (e) {
      setErr(e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="modal-bg" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <h3>Nouveau patient</h3>
        {err && (
          <div style={{
            background: 'var(--color-error-bg))', border: '1px solid var(--color-error))',
            borderRadius: 'var(--radius-sm))', padding: '10px 13px',
            color: 'var(--color-error))', fontSize: 12.5, marginBottom: 14,
          }}>{err}</div>
        )}
        <div className="row2">
          <div className="field"><label>Prénom</label><input value={f.first_name} onChange={set('first_name')} autoFocus /></div>
          <div className="field"><label>Nom</label><input value={f.last_name} onChange={set('last_name')} /></div>
        </div>
        <div className="row2">
          <div className="field"><label>Date de naissance</label><input type="date" value={f.birth_date} onChange={set('birth_date')} /></div>
          <div className="field">
            <label>Sexe</label>
            <select value={f.sex} onChange={set('sex')}>
              <option value="F">Femme</option>
              <option value="M">Homme</option>
            </select>
          </div>
        </div>
        <div className="field"><label>Motif / maladie</label><input value={f.condition} onChange={set('condition')} placeholder="Hypertension, diabète…" /></div>
        <div className="field"><label>Régime d'assurance (optionnel)</label><input value={f.insurance_regime} onChange={set('insurance_regime')} placeholder="CNAM, STAR, Allianz…" /></div>
        <div className="modal-actions">
          <button className="btn gh" onClick={onClose}>Annuler</button>
          <button className="btn" disabled={busy || !f.first_name || !f.last_name} onClick={save}>
            {busy ? 'Enregistrement…' : 'Créer le patient'}
          </button>
        </div>
      </div>
    </div>
  );
}
