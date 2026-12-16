import { useEffect, useState } from 'react';
import { api } from '../api';
import { Icon } from '../components/ui';

const states = {
  loading: 'Vérification…', installed: 'Modèle installé', missing: 'Modèle absent',
  disabled: 'Assistant désactivé', offline: 'Ollama indisponible',
};

function DraftForm() {
  const [notes, setNotes] = useState('');
  const [draft, setDraft] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [approved, setApproved] = useState(false);
  const [copied, setCopied] = useState(false);

  async function generate(event) {
    event.preventDefault();
    if (busy || notes.trim().length < 3 || draft !== null) return;
    setBusy(true);
    setError('');
    try {
      const result = await api.draftNotes(notes.trim());
      setDraft(result.draft);
    } catch (err) {
      setError(err instanceof TypeError ? 'Service inaccessible. Réessayez.' : err.message);
    } finally {
      setBusy(false);
    }
  }

  function edit(value) {
    setDraft(value);
    setApproved(false);
    setCopied(false);
    setError('');
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(draft);
      setCopied(true);
      setError('');
    } catch {
      setError('Copie automatique impossible. Sélectionnez le texte pour le copier.');
    }
  }

  return <form className="ws-draft" onSubmit={generate} autoComplete="off">
    <p>Reformulez vos notes en français. Retirez les noms, coordonnées et tout détail identifiable avant l’envoi.</p>
    <div className="ws-row">
      <label htmlFor="notes">Notes anonymisées</label>
      {!notes && <button type="button" className="ws-text" onClick={() => setNotes('Entretien vidéo de suivi. Document transmis. Un autre rendez-vous est prévu mardi.')}>Exemple fictif</button>}
    </div>
    <textarea id="notes" value={notes} rows={draft === null ? 4 : 2} required minLength={3} maxLength={4000}
      readOnly={busy || draft !== null} onChange={e => setNotes(e.target.value)} placeholder="Ajoutez ici vos notes de consultation…" />
    {draft === null ? <div className="ws-row">
      <button className="ws-primary" disabled={busy || notes.trim().length < 3}>
        <Icon name="spark" size={18} />{busy ? 'Rédaction en cours…' : 'Créer le brouillon'}
      </button>
      <small>{notes.length} / 4 000</small>
    </div> : <>
      <label htmlFor="draft">Brouillon à relire et à corriger</label>
      <textarea id="draft" value={draft} rows={6} onChange={e => edit(e.target.value)} />
      <p>L’IA peut se tromper. Comparez chaque information aux notes d’origine. Aucun ajout automatique au dossier.</p>
      <label className="ws-check"><input type="checkbox" checked={approved} onChange={e => setApproved(e.target.checked)} />J’ai relu et validé le texte.</label>
      <div className="ws-row">
        <button type="button" className="ws-primary" disabled={!approved || !draft.trim()} onClick={copy}>
          <Icon name="copy" size={16} />{copied ? 'Copié' : 'Copier'}
        </button>
        <button type="button" className="ws-text" onClick={() => edit(null)}>Supprimer le brouillon</button>
      </div>
    </>}
    {error && <p role="alert">{error}</p>}
  </form>;
}

export default function MedGemma({ doctor = false }) {
  const [model, setModel] = useState({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    api.modelStatus().then(data => { if (active) setModel(data); })
      .catch(() => { if (active) setModel({ status: 'offline' }); });
    return () => { active = false; };
  }, [attempt]);
  const ready = model.status === 'installed';
  return <section className="ws-card">
    <h3><Icon name="spark" size={22} />{doctor ? 'Assistant de rédaction' : 'Assistant médical local'}</h3>
    <div className="ws-row ws-status" role="status">
      <span data-ready={ready}>{model.model || 'MedGemma'} · {states[model.status]}</span>
      {(!doctor || !ready) && <button disabled={model.status === 'loading'} aria-label="Vérifier le modèle"
        onClick={() => { setModel({ status: 'loading' }); setAttempt(v => v + 1); }}><Icon name="refresh" size={17} /></button>}
    </div>
    {doctor && ready && <DraftForm />}
    {!doctor && <p>Ollama · La rédaction de brouillons est réservée aux médecins.</p>}
  </section>;
}
