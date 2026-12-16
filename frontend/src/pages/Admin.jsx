import { useEffect, useState } from 'react';
import { api } from '../api';
import RegistrationPortrait from '../components/RegistrationPortrait';
import { Icon, Avatar, StatusChip } from '../components/ui';
import { useToast } from '../components/Toast';
import { roleLabels } from '../auth';

/* ─── Users ──────────────────────────────────────── */
const verificationLabels = {
  pending: 'À vérifier', interview: 'Entretien', verified: 'Vérifié', rejected: 'Refusé',
};

export function Users() {
  const [rows, setRows] = useState([]);
  const [open, setOpen] = useState(false);
  const [review, setReview] = useState(null);
  const toast = useToast();
  const load = () => api.users().then(setRows).catch(() => {});
  useEffect(() => { load(); }, []);

  const pending = rows.filter(u => u.role === 'doctor' || u.role === 'doctor_pending')
    .filter(u => u.verification_status !== 'verified');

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
                <th>Vérification</th>
                <th>Statut</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((u) => (
                <tr key={u.id}>
                  <td>
                    <div className="nm">
                      <Avatar role={u.role} gender={u.avatar_gender} variant={u.avatar_variant} accent={u.avatar_accent} name={u.full_name} />
                      <div>
                        <b>{u.full_name}</b>
                        <small>{u.email}</small>
                      </div>
                    </div>
                  </td>
                  <td>{roleLabels[u.role] || u.role}</td>
                  <td>{u.specialty || '—'}</td>
                  <td>
                    {u.role === 'doctor' || u.role === 'doctor_pending' ? (
                      <div className="verify-cell">
                        <span className={'chip ' + (u.verification_status === 'verified' ? 'c-ok'
                          : u.verification_status === 'rejected' ? 'c-warn' : 'c-wait')}>
                          <span className="sd" />{verificationLabels[u.verification_status] || 'À vérifier'}
                        </span>
                        {u.verification_status !== 'verified' && (
                          <button type="button" className="btn gh sm" onClick={() => setReview(u)}>
                            Décider
                          </button>
                        )}
                      </div>
                    ) : '—'}
                  </td>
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
      {review && (
        <VerificationModal
          user={review}
          onClose={() => setReview(null)}
          onSaved={(msg) => { setReview(null); load(); toast(msg); }}
          onError={(msg) => toast(msg, 'error')}
        />
      )}
      {pending.length > 0 && (
        <p className="verify-hint" role="status">
          {pending.length} candidature{pending.length > 1 ? 's' : ''} en attente de vérification.
        </p>
      )}
    </>
  );
}

function VerificationModal({ user, onClose, onSaved, onError }) {
  const [note, setNote] = useState(user.verification_note || '');
  const [busy, setBusy] = useState(false);
  const decide = async (decision) => {
    if (busy) return;
    setBusy(true);
    try {
      await api.verifyUser(user.id, { decision, note: note.trim() || null });
      onSaved(decision === 'approve' ? 'Médecin validé.' : decision === 'reject'
        ? 'Candidature refusée.' : 'Entretien enregistré.');
    } catch (e) { onError(e.message); }
    finally { setBusy(false); }
  };
  return (
    <div className="modal-bg" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()} role="dialog" aria-modal="true"
        aria-label={`Vérification de ${user.full_name}`}>
        <h3>Vérifier le médecin</h3>
        <div className="verify-summary">
          <Avatar role={user.role} gender={user.avatar_gender} variant={user.avatar_variant}
            accent={user.avatar_accent} name={user.full_name} />
          <div>
            <b>{user.full_name}</b>
            <small>{user.email}</small>
            <small>{user.specialty || 'Spécialité non renseignée'}</small>
          </div>
        </div>
        <label className="verify-note">Motif / note de vérification
          <textarea rows="3" maxLength={500} value={note} onChange={e => setNote(e.target.value)}
            placeholder="Pièces reçues, entretien réalisé, motif du refus…" />
        </label>
        <div className="modal-actions">
          <button type="button" className="btn gh" onClick={onClose}>Annuler</button>
          <button type="button" className="btn gh" disabled={busy} onClick={() => decide('interview')}>Entretien</button>
          <button type="button" className="btn danger" disabled={busy || !note.trim()} onClick={() => decide('reject')}>Refuser</button>
          <button type="button" className="btn" disabled={busy} onClick={() => decide('approve')}>Valider</button>
        </div>
      </div>
    </div>
  );
}

function CreateUserModal({ onClose, onSaved, onError }) {
  const [f, setF] = useState({ full_name: '', email: '', password: '', role: 'doctor', specialty: '' });
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const save = async event => {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    try { await api.createUser(f); onSaved(); }
    catch (e) { onError(e.message); }
    finally { setBusy(false); }
  };
  return (
    <div className="modal-bg" onClick={onClose}>
      <form className="modal" onSubmit={save} onClick={(e) => e.stopPropagation()}>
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
        <RegistrationPortrait role={f.role} name={f.full_name} value={f}
          onChange={portrait => setF({ ...f, ...portrait })} />
        {f.role === 'doctor' && (
          <div className="field"><label>Spécialité</label><input value={f.specialty} onChange={set('specialty')} placeholder="Cardiologie, Neurologie…" /></div>
        )}
        <div className="modal-actions">
          <button type="button" className="btn gh" onClick={onClose}>Annuler</button>
          <button className="btn" disabled={busy || !f.full_name || !f.email || !f.password} onClick={save}>
            {busy ? 'Création…' : 'Créer le compte'}
          </button>
        </div>
      </form>
    </div>
  );
}
