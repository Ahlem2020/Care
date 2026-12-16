import { useContext, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../auth';
import { api } from '../api';
import { ContactsContext } from '../components/useContacts';
import { Calendar, Booking, time, localDay, longDay, when } from '../components/Calendar';
import { Icon } from '../components/ui';

function Publish({ day, slots, update }) {
  const [weeks, setWeeks] = useState(1);
  const [picked, setPicked] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [allDay, setAllDay] = useState(false);
  const start = new Date(day);
  start.setHours(0,0,0,0);
  const minutes = 60000;
  const step = 30 * minutes;
  const first = Math.ceil(start.getTime()/step)*step;
  const choices = [];
  for (let t=first; localDay(new Date(t)) === localDay(day); t+=step) {
    if (t <= Date.now() || t > Date.now()+180*86400000) continue;
    choices.push(new Date(t));
  }
  const taken = new Set(slots.map(s => +new Date(s.start)));
  const selected = picked.filter(value => choices.some(t => +t === value) && !taken.has(value));
  // Repeat by local calendar date so the published hour survives daylight saving changes.
  const starts = new Set();
  for (const value of selected) {
    for (let week = 0; week < weeks; week++) {
      const date = new Date(value);
      if (week) date.setDate(date.getDate() + 7 * week);
      if (!taken.has(+date) && time(date) === time(new Date(value)) && +date <= Date.now()+180*86400000) {
        starts.add(+date);
      }
    }
  }
  const skipped = selected.length * weeks - starts.size;
  async function publish() {
    if (!starts.size || busy) return;
    setBusy(true);
    setError('');
    try {
      await api.publish([...starts].map(t => new Date(t).toISOString()));
      setPicked([]);
      update('Disponibilités publiées sur votre profil.');
    } catch (err) { setError(err.message); update(''); }
    finally { setBusy(false); }
  }
  if (!choices.length) return null;
  const daytime = choices.filter(t => t.getHours() >= 8 && t.getHours() < 19);
  return <div className="cal-publish">
    <h3>Ouvrir des créneaux</h3>
    <p>Choisissez une ou plusieurs heures de début pour le {longDay(day)}.</p>
    <div className="cal-times">
      {(allDay || !daytime.length ? choices : daytime).map(t =>
        <button key={+t} disabled={busy || taken.has(+t)} aria-pressed={selected.includes(+t)}
          onClick={() => setPicked(old => old.includes(+t) ? old.filter(v => v!==+t) : [...old,+t])}>
          {time(t)}
        </button>)}
    </div>
    {!allDay && !!daytime.length && daytime.length < choices.length && <button className="cal-text" onClick={() => setAllDay(true)}>Voir toute la journée</button>}
    <label className="cal-repeat">Répéter ces horaires
      <select value={weeks} onChange={e => setWeeks(Number(e.target.value))} disabled={busy}>
        <option value="1">Cette date uniquement</option>
        {[2,3,4].map(n => <option key={n} value={n}>Chaque semaine pendant {n} semaines</option>)}
      </select>
    </label>
    {weeks > 1 && starts.size > 0 && <p role="status">{Array.from(new Set([...starts].sort((a,b) => a-b).map(t => longDay(new Date(t))))).join(' · ')}</p>}
    {skipped > 0 && <p>Horaires déjà pris ou hors plage ignorés ({skipped}).</p>}
    {error && <p role="alert">{error}</p>}
    <button className="cal-primary" disabled={busy || !starts.size} onClick={publish}>
      {busy ? 'Publication…' : 'Publier les disponibilités' + (starts.size ? ' ('+starts.size+')' : '')}
    </button>
  </div>;
}

function Visit({ slot, doctor, update }) {
  const [action, setAction] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const { refresh } = useContext(ContactsContext);
  const past = new Date(slot.start) <= new Date();
  async function cancel() {
    setBusy(true);
    try {
      await api.cancelAppointment(slot.id, doctor ? slot.peer : undefined);
      refresh();
      update(slot.booked ? 'Rendez-vous annulé. Votre interlocuteur a été prévenu.' : 'Créneau retiré.');
      setAction('');
    } catch (err) { setError(err.message); update(''); }
    finally { setBusy(false); }
  }
  return <article className="cal-visit">
    <div className="cal-visit-head">
      <strong>{when(slot.start)}</strong>
      <span>{slot.booked ? slot.name : 'Disponible'}</span>
    </div>
    <div className="cal-actions">
      {slot.booked && <Link to={'/contacts?avec='+slot.peer}>Conversation</Link>}
      {!past && !doctor && <button onClick={() => setAction('move')}>Déplacer</button>}
      {!past && <button onClick={() => setAction('cancel')}>{slot.booked ? 'Annuler le rendez-vous' : 'Retirer'}</button>}
    </div>
    {action && <div className="cal-review">
      {action === 'cancel' ? <>
        <p>{slot.booked ? 'Confirmer l’annulation ? Une notification sera envoyée.' : 'Retirer ce créneau du profil ?'}</p>
        <button className="cal-primary" disabled={busy} onClick={cancel}>Confirmer</button>
      </> : <Booking doctorId={slot.peer} replace={slot} onBooked={() => { setAction(''); update('Rendez-vous déplacé.'); }} />}
      <button className="cal-text" disabled={busy} onClick={() => setAction('')}>Retour</button>
    </div>}
    {error && <p role="alert">{error}</p>}
  </article>;
}

export default function Agenda() {
  const { user } = useAuth();
  const doctor = user.role === 'doctor';
  const [day, setDay] = useState(new Date());
  const [view, setView] = useState(doctor ? 'day' : 'next');
  const [slots, setSlots] = useState(null);
  const [error, setError] = useState(false);
  const [notice, setNotice] = useState('');
  const [version, setVersion] = useState(0);
  const update = text => { setNotice(text); setVersion(n => n+1); };

  useEffect(() => {
    let active = true;
    const load = () => api.agenda().then(rows => {
      if (active) { setSlots(rows); setError(false); }
    }).catch(() => { if (active) setError(true); });
    load();
    const timer = setInterval(() => { if (!document.hidden) load(); }, 15000);
    window.addEventListener('focus', load);
    return () => { active = false; clearInterval(timer); window.removeEventListener('focus', load); };
  }, [version]);
  const list = slots?.filter(slot => view === 'day' ? localDay(new Date(slot.start)) === localDay(day)
    : slot.booked && +new Date(slot.start) + 1800000 > Date.now());

  return <div className="cal-agenda">
    <div className="cal-title"><h2>Mon agenda</h2>
      {doctor ? <Link to={'/medecin/praticien-'+user.id}>Voir mon profil</Link> : <Link to="/medecins?slots=1">Prendre rendez-vous</Link>}
    </div>
    {notice && <p role="status">{notice}</p>}
    {error && <p role="alert">Synchronisation impossible. <button className="cal-text" onClick={() => update('')}>Réessayer</button></p>}
    {!slots ? !error && <p>Chargement…</p> : <div className="cal-layout">
      <aside>
        <Calendar slots={slots} value={day} onChange={d => { setDay(d); setView('day'); setNotice(''); }} />
        <p><Icon name="calendar" size={17} />Les points indiquent les jours avec {doctor ? 'des créneaux ou des rendez-vous' : 'des rendez-vous'}.</p>
        <button className="cal-text" onClick={() => setView('next')}>Tous les rendez-vous à venir</button>
      </aside>
      <section>
        <h2>{view === 'next' ? 'Rendez-vous à venir' : longDay(day)}</h2>
        {!list.length && <p>{view === 'next' ? 'Aucun rendez-vous prévu.' : 'Aucun créneau pour cette journée.'}</p>}
        {list.map(slot => <Visit key={slot.id + '-' + slot.peer} slot={slot} doctor={doctor} update={update} />)}
        {doctor && view === 'next' && <p>Sélectionnez une date pour gérer vos disponibilités.</p>}
        {doctor && view === 'day' && <Publish key={localDay(day)} day={day} slots={slots} update={update} />}
      </section>
    </div>}
  </div>;
}
