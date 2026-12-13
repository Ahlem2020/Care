import { useEffect, useState } from 'react';
import { api } from '../api';
import { Icon } from '../components/ui';
import { useToast } from '../components/Toast';

export default function Ordonnances() {
  const [templates, setTemplates] = useState([]);
  const [open, setOpen]           = useState(false);
  const [loading, setLoading]     = useState(true);
  const toast = useToast();

  const load = () => {
    setLoading(true);
    api.templates().then((r) => { setTemplates(r); setLoading(false); }).catch(() => setLoading(false));
  };
  useEffect(() => { load(); }, []);

  return (
    <>
      <div className="secthead">
        <h2>Mes modèles d'ordonnance</h2>
        <button className="btn sm" onClick={() => setOpen(true)}>
          <Icon name="plus" size={15} />Créer un modèle
        </button>
      </div>

      {loading ? (
        <div className="card">
          <div className="cb" style={{ padding: '8px 0' }}>
            {[1, 2, 3].map((i) => (
              <div key={i} className="skel-row">
                <div className="skel skel-block" style={{ width: 36, height: 36, borderRadius: 'var(--radius-sm))' }} />
                <div style={{ flex: 1 }}>
                  <div className="skel skel-block" style={{ width: '30%', height: 14, marginBottom: 6 }} />
                  <div className="skel skel-block" style={{ width: '55%', height: 10 }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : templates.length > 0 ? (
        <div className="tmpl">
          {templates.map((t) => (
            <div className="tcard" key={t.id}>
              <div className="tcard-icon"><Icon name="rx" size={18} /></div>
              <b>{t.name}</b>
              <small>{t.lines.length} ligne{t.lines.length > 1 ? 's' : ''}</small>
              <ul>
                {t.lines.slice(0, 4).map((l, i) => <li key={i}>{l}</li>)}
                {t.lines.length > 4 && <li style={{ opacity: .5 }}>+{t.lines.length - 4} de plus…</li>}
              </ul>
            </div>
          ))}
        </div>
      ) : (
        <div style={{
          background: 'var(--color-ground))', border: '1px solid var(--color-line))',
          borderRadius: 'var(--radius-lg))', padding: '48px 24px',
          textAlign: 'center', boxShadow: 'var(--shadow-sm))',
        }}>
          <div style={{
            width: 56, height: 56, borderRadius: 'var(--radius-lg))',
            background: 'var(--color-accent-soft))', color: 'var(--color-ink))',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            margin: '0 auto 14px',
          }}>
            <Icon name="rx" size={26} />
          </div>
          <p style={{ fontWeight: 600, color: 'var(--color-ink))', marginBottom: 6 }}>Aucun modèle</p>
          <p style={{ color: 'var(--color-ink-muted))', fontSize: 13, marginBottom: 18 }}>
            Créez vos propres modèles d'ordonnance réutilisables.
          </p>
          <button className="btn" onClick={() => setOpen(true)}>
            <Icon name="plus" size={15} />Créer un modèle
          </button>
        </div>
      )}

      {open && (
        <TemplateModal
          onClose={() => setOpen(false)}
          onSaved={() => { setOpen(false); load(); toast('Modèle d\'ordonnance créé.'); }}
        />
      )}
    </>
  );
}

function TemplateModal({ onClose, onSaved }) {
  const [name, setName] = useState('');
  const [text, setText] = useState('');

  const save = async () => {
    const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);
    await api.createTemplate({ name, lines });
    onSaved();
  };

  return (
    <div className="modal-bg" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <h3>Nouveau modèle d'ordonnance</h3>
        <div className="field">
          <label>Nom du modèle</label>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="ex. Hypertension — suivi"
            autoFocus
          />
        </div>
        <div className="field">
          <label>Lignes de prescription (une par ligne)</label>
          <textarea
            rows={5}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={'Amlodipine 5 mg · 1/j · 90 jours\nRégime hyposodé\nContrôle TA dans 4 semaines'}
          />
        </div>
        <div className="modal-actions">
          <button className="btn gh" onClick={onClose}>Annuler</button>
          <button className="btn" disabled={!name || !text.trim()} onClick={save}>
            <Icon name="check" size={14} />Enregistrer
          </button>
        </div>
      </div>
    </div>
  );
}
