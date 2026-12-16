import { useContext, useState } from 'react';
import { useParams, useLocation, Link } from 'react-router-dom';
import { PublicHeader, PublicFooter } from '../components/PublicChrome';
import { Booking } from '../components/Calendar';
import { Icon } from '../components/ui';
import { useAuth } from '../auth';
import { ContactsContext } from '../components/useContacts';
import { api } from '../api';
import { DEMO_DOCTORS } from '../data/doctors';
import { useDirectory, DoctorFacts, Portrait } from './DirectoryParts';

function Contact({ doctor }) {
  const { user, loading } = useAuth();
  const { pathname, state } = useLocation();
  const [mode, setMode] = useState(['book','request'].includes(state?.mode) ? state.mode : doctor.next ? 'book' : 'message');
  const [body, setBody] = useState('');
  const { rows, refresh, error: syncError } = useContext(ContactsContext);
  const thread = rows?.find(row => row.id === doctor.id);
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const request = mode === 'request';
  const inbox = '/contacts?avec=' + doctor.id;
  async function submit(e) {
    e.preventDefault();
    if (busy || (!request && !body.trim())) return;
    setBusy(true);
    setError('');
    try {
      await api.contactSend(doctor.id, mode, body.trim());
      setSent(true);
      refresh();
    } catch (err) {
      setError(err instanceof TypeError ? 'Envoi impossible. Vérifiez votre connexion.' : err.message);
    } finally { setBusy(false); }
  }

  if (doctor.preview) return <><h2>Profil illustratif</h2><p>Ce profil de la carte ne reçoit pas de messages.</p><Link className="ml-button" to="/medecins">Voir les médecins joignables</Link></>;
  if (loading) return <p>Chargement…</p>;
  if (sent) return <div role="status">
    <Icon name="check-circle" size={38} /><h2>{request ? 'Demande envoyée' : 'Message envoyé'}</h2>
    <p>Une notification attend {doctor.name} dans son espace. Vous retrouverez la réponse dans vos échanges.</p>
    <Link className="ml-button" to={inbox}>Voir la conversation <Icon name="arrow-right" size={18} /></Link>
  </div>;
  const status = thread?.status;
  return <>
    <h2>Contacter le médecin</h2>
    {user && user.role !== 'patient' ? <p>Les demandes de suivi et les messages depuis l’annuaire sont réservés aux comptes patients.</p> : <>
      <div className="find-modes" role="group" aria-label="Type de contact">
        <button aria-pressed={mode === 'book'} disabled={busy} onClick={() => setMode('book')}><Icon name="calendar" size={18} />Rendez-vous</button>
        <button aria-pressed={mode === 'message'} disabled={busy} onClick={() => setMode('message')}><Icon name="chat" size={18} />Message</button>
        <button aria-pressed={request} disabled={busy} onClick={() => setMode('request')}><Icon name="user-plus" size={18} />Demande de suivi</button>
      </div>
      {mode === 'book' ? <Booking doctorId={doctor.id} initialSlot={state?.slot} /> : <>
      {status === 'pending' && <p role="status">Votre demande de suivi attend une réponse.</p>}
      {status === 'accepted' && <p role="status">Ce médecin a accepté votre demande de suivi.</p>}
      {(!request || !['pending','accepted'].includes(status)) && <>
        <p>{request ? 'En cas d’accord, votre nom sera ajouté à la liste de patients de ce médecin et un dossier sera créé.' : 'Écrivez directement au médecin sans demander de suivi.'}</p>
        {!user ? <div className="find-login">
          <Link state={{returnTo: pathname, mode}} className="ml-button" to="/login">Se connecter pour continuer</Link>
          <Link state={{returnTo: pathname, mode}} to="/register">Créer un compte patient</Link>
        </div> : <form onSubmit={submit}>
          <label>{request ? 'Message facultatif' : 'Votre message'}
            <textarea rows={4} maxLength={1500} required={!request} value={body} disabled={busy}
              placeholder={request ? 'Bonjour, accepteriez-vous de me suivre ?' : 'Bonjour, je souhaite vous poser une question…'}
              onChange={e => setBody(e.target.value)} />
          </label>
          <small>Évitez les données sensibles. Ce canal ne traite pas les urgences.</small>
          <button type="submit" className="ml-button" disabled={busy || (!request && !body.trim())}>
            <Icon name="send" size={18} />{busy ? 'Envoi…' : request ? 'Envoyer ma demande' : 'Envoyer le message'}
          </button>
        </form>}
      </>}
      </>}
      {syncError && <p role="alert">Historique indisponible. <button onClick={refresh}>Actualiser</button></p>}
      {error && <p role="alert">{error}</p>}
      {thread && <Link className="ml-more" to={inbox}>Retrouver nos échanges <Icon name="arrow-right" size={16} /></Link>}
    </>}
  </>;
}

export default function DoctorProfile() {
  const { slug } = useParams();
  const { state } = useLocation();
  const { rows, loading } = useDirectory();
  const [copy, setCopy] = useState('');
  const preview = DEMO_DOCTORS.find(d => d.slug === slug);
  const doctor = preview ? {...preview, preview:true} : rows?.find(d => d.slug === slug);
  const back = '/medecins' + (state?.directorySearch ? '?' + state.directorySearch : '');
  async function share() {
    try {
      if (navigator.share) await navigator.share({ title: doctor.name, url: location.href });
      else { await navigator.clipboard.writeText(location.href); setCopy('Lien copié'); }
    } catch (err) {
      if (err.name !== 'AbortError') setCopy('Copiez le lien depuis la barre d’adresse.');
    }
  }
  return <div className="public-home find">
    <PublicHeader />
    <main id="main-content" className="ml-wrap find-profile">
      <Link to={back}><Icon name="arrow-left" size={17} /> Retour à l’annuaire</Link>
      {doctor ? <div className="find-columns">
        <article>
          <div className="find-cover"><Portrait doctor={doctor} size={124} />
            <div>
              <h1>{doctor.name}</h1><p>{doctor.specialties.join(' · ') || 'Médecin'}</p>
              <small><Icon name={doctor.demo || preview ? 'info' : 'shield-check'} size={17} />
                {preview ? 'Exemple de profil' : doctor.demo ? 'Compte de démonstration' : 'Compte validé par la plateforme'}</small>
            </div>
          </div>
          <h2>Informations pratiques</h2>
          {doctor.bio && <p>{doctor.bio}</p>}
          <DoctorFacts doctor={doctor} />
          <button className="find-share" onClick={share}><Icon name="share" size={17} />Partager le profil</button>
          <span role="status">{copy}</span>
        </article>
        <aside className="find-contact"><Contact key={doctor.slug} doctor={doctor} /></aside>
      </div> : !rows ? loading : <div className="find-state"><h1>Profil introuvable</h1><Link to="/medecins">Voir les médecins</Link></div>}
    </main>
    <PublicFooter />
  </div>;
}
