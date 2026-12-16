import { useContext, useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useAuth } from '../auth';
import { api } from '../api';
import { ContactsContext } from '../components/useContacts';
import { Avatar, Icon } from '../components/ui';
import './Contacts.css';

const labels = { booked: 'Rendez-vous confirmé', cancelled: 'Rendez-vous annulé', message: 'Message', request: 'Demande de suivi', accepted: 'Suivi accepté', declined: 'Suivi refusé' };
const date = value => new Date(value).toLocaleString('fr-FR', { dateStyle:'short', timeStyle:'short' });

function Conversation({ peer, doctor }) {
  const { refresh } = useContext(ContactsContext);
  const [items, setItems] = useState([]);
  const [earlier, setEarlier] = useState(null);
  const [body, setBody] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);
  const history = useRef(null);
  const { id, last, unread } = peer;

  useEffect(() => {
    let live = true;
    async function load() {
      try {
        const page = await api.contactHistory(id);
        if (!live) return;
        setItems(old => [...old.filter(e => e.id < page.items[0]?.id), ...page.items]);
        setEarlier(old => old ?? page.earlier);
        requestAnimationFrame(() => {
          if (history.current) history.current.scrollTop = history.current.scrollHeight;
        });
        if (unread && !document.hidden) {
          await api.contactRead(id, last);
          if (live) refresh();
        }
      } catch {
        if (live) setError('Impossible de synchroniser la conversation.');
      }
    }
    load();
    const visible = () => { if (!document.hidden) load(); };
    document.addEventListener('visibilitychange', visible);
    return () => { live = false; document.removeEventListener('visibilitychange', visible); };
  }, [id, last, unread, refresh, retry]);

  async function older() {
    try {
      setBusy(true);
      const page = await api.contactHistory(id, items[0].id);
      const height = history.current.scrollHeight;
      setItems(old => [...page.items, ...old]);
      setEarlier(page.earlier);
      requestAnimationFrame(() => {
        if (history.current) history.current.scrollTop = history.current.scrollHeight - height;
      });
    } catch { setError('Chargement impossible.'); }
    finally { setBusy(false); }
  }

  async function send(kind) {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      await api.contactSend(id, kind, kind === 'message' ? body.trim() : '');
      if (kind === 'message') setBody('');
      await refresh();
    } catch (err) {
      setError(err instanceof TypeError ? 'Connexion interrompue. Vérifiez vos échanges avant de renvoyer.' : err.message);
    } finally { setBusy(false); }
  }
  return <section className="care-thread">
    <div className="care-heading">
      <Link to="/contacts" aria-label="Retour aux échanges"><Icon name="arrow-left" size={20} /></Link>
      <h2>{peer.name}</h2>
      {doctor && peer.record && <Link to={'/patients/' + peer.record}>Ouvrir le dossier</Link>}
      {!doctor && <Link to={'/medecin/praticien-' + id}>Voir le profil</Link>}
    </div>
    {peer.status === 'pending' && <div className="care-request">
      <p>{doctor ? 'Accepter ce suivi créera un dossier dans « Mes patients ».' : 'Votre demande de suivi est en attente.'}</p>
      {doctor && <>
        <button disabled={busy} onClick={() => send('accepted')}>Accepter</button>
        <button disabled={busy} onClick={() => send('declined')}>Refuser</button>
      </>}
    </div>}
    <div className="care-history" ref={history} role="log" aria-label="Historique">
      {earlier && <button onClick={older} disabled={busy}>Messages précédents</button>}
      {items.map(item => <article key={item.id} data-mine={item.mine}>
        {item.kind !== 'message' && <strong>{labels[item.kind]}</strong>}
        {['booked','cancelled'].includes(item.kind) ? <p>{date(item.body)} · <Link to="/agenda"><u>Mon agenda</u></Link></p> : item.body && <p>{item.body}</p>}
        <small>{item.mine ? 'Vous · ' : ''}{date(item.date)}</small>
      </article>)}
    </div>
    {error && <div role="alert">{error} <button onClick={() => { setError(''); setRetry(r => r+1); }}>Actualiser</button></div>}
    <form onSubmit={e => { e.preventDefault(); if (body.trim()) send('message'); }}>
      <textarea aria-label="Votre réponse" placeholder="Écrire une réponse…" rows={2} maxLength={1500}
        value={body} onChange={e => setBody(e.target.value)} disabled={busy} />
      <button type="submit" disabled={busy || !body.trim()} aria-label="Envoyer"><Icon name="send" size={19} /></button>
    </form>
  </section>;
}

export default function Contacts() {
  const { user } = useAuth();
  const doctor = user.role === 'doctor';
  const { rows, error, refresh } = useContext(ContactsContext);
  const [params] = useSearchParams();
  const peer = rows?.find(row => String(row.id) === params.get('avec'));
  return <div className="care-inbox">
    {error && <p role="alert">Synchronisation indisponible. <button onClick={refresh}>Réessayer</button></p>}
    {!rows ? !error && <p>Chargement des échanges…</p> : !rows.length ? <div className="care-empty">
      <Icon name="chat" size={38} /><h2>Aucun échange pour le moment</h2>
      <p>{doctor ? 'Les demandes de suivi et les messages des patients apparaîtront ici.' : 'Ouvrez le profil d’un médecin pour lui écrire ou demander un suivi.'}</p>
      {!doctor && <Link to="/medecins">Trouver un médecin</Link>}
    </div> : <div className="care-panels" data-open={!!peer}>
      <div className="care-list">
        <h2>Demandes et messages</h2>
        {rows.map(row => <Link key={row.id} to={'/contacts?avec=' + row.id} aria-current={peer === row ? 'page' : undefined}>
          <Avatar role={doctor ? 'patient' : 'doctor'} name={row.name} gender={row.gender} variant={row.variant} />
          <div><strong>{row.name}</strong>
            <p>{row.status === 'pending' ? 'Suivi en attente' : labels[row.kind]}</p>
            <small>{date(row.date)}</small>
          </div>
          {!!row.unread && <b aria-label={row.unread + ' non lus'}>{row.unread}</b>}
        </Link>)}
      </div>
      {peer ? <Conversation key={peer.id} peer={peer} doctor={doctor} /> :
        <div className="care-empty"><Icon name="chat" size={35} />Sélectionnez un échange pour le lire.</div>}
    </div>}
  </div>;
}
