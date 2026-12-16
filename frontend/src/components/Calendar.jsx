import { useCallback, useState, useContext } from 'react';
import { Link } from 'react-router-dom';
import { Icon } from './ui';
import { api } from '../api';
import { useAuth } from '../auth';
import { ContactsContext } from './useContacts';
import { useAvailability } from './useAvailability';
import './Calendar.css';

const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
export const localDay = date => [date.getFullYear(), date.getMonth(), date.getDate()].join('-');
export const longDay = date => date.toLocaleDateString('fr-FR', {weekday:'long', day:'numeric', month:'long'});
export const time = date => date.toLocaleTimeString('fr-FR', {hour:'2-digit', minute:'2-digit'});
export const when = value => new Date(value).toLocaleString('fr-FR',{dateStyle:'long',timeStyle:'short'});

export function Calendar({ slots, value, onChange, booking = false }) {
  const [month, setMonth] = useState(() => new Date(value.getFullYear(), value.getMonth(), 1));
  const today = new Date();
  const min = new Date(today.getTime() - (booking ? 0 : 90 * 86400000));
  min.setHours(0,0,0,0);
  const max = new Date(today.getTime() + 180 * 86400000);
  const offset = (month.getDay()+6)%7;
  const days = new Date(month.getFullYear(), month.getMonth()+1, 0).getDate();
  const change = delta => setMonth(new Date(month.getFullYear(), month.getMonth()+delta, 1));
  const marked = new Set(slots.map(s => localDay(new Date(s.start))));
  return <div className="cal-month">
    <div className="cal-nav">
      <button type="button" aria-label="Mois précédent" disabled={month <= min} onClick={() => change(-1)}><Icon name="chevron-left" size={18} /></button>
      <strong aria-live="polite">{month.toLocaleDateString('fr-FR',{month:'long',year:'numeric'})}</strong>
      <button type="button" aria-label="Mois suivant" disabled={new Date(month.getFullYear(),month.getMonth()+1,1) > max} onClick={() => change(1)}><Icon name="chevron-right" size={18} /></button>
    </div>
    <div className="cal-days">
      {['Lu','Ma','Me','Je','Ve','Sa','Di'].map(day => <span key={day}>{day}</span>)}
      {Array.from({length:days}, (_,i) => {
        const date = new Date(month.getFullYear(), month.getMonth(), i+1);
        const has = marked.has(localDay(date));
        return <button key={i} type="button" style={i===0 ? { gridColumnStart: offset+1 } : undefined}
          disabled={date < min || date > max || (booking && !has)}
          aria-pressed={localDay(date) === localDay(value)} aria-label={longDay(date) + (has ? ', créneaux' : '')}
          data-marked={has} onClick={() => onChange(date)}>{i+1}</button>;
      })}
    </div>
    <small>30 min par créneau · Heure locale ({zone})</small>
  </div>;
}

export function Booking({ doctorId, replace, onBooked, initialSlot }) {
  const { user } = useAuth();
  const { refresh } = useContext(ContactsContext);
  const [slots, setSlots] = useState(null);
  const [day, setDay] = useState(null);
  const [selection, choose] = useState(initialSlot ?? null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(null);
  const [offline, setOffline] = useState(false);
  const load = useCallback(() => api.available(doctorId), [doctorId]);
  const receive = useCallback(list => {
    setOffline(false);
    setSlots(list);
  }, []);
  const fail = useCallback(() => setOffline(true), []);
  useAvailability(load, receive, fail);
  const chosen = slots?.find(s => s.id === selection);
  const lost = selection != null && !chosen;
  const current = chosen ? new Date(chosen.start) :
    day && slots?.some(s => localDay(new Date(s.start)) === localDay(day)) ? day :
    slots?.length ? new Date(slots[0].start) : null;
  const notice = lost && <p role="status">Ce créneau n’est plus disponible. Choisissez une autre heure.</p>;

  async function confirm() {
    if (!chosen || busy || offline) return;
    setBusy(true);
    try {
      const result = await api.book(chosen.id, replace?.id, doctorId, chosen.start);
      setDone(result.start);
      window.dispatchEvent(new Event('availabilitychange'));
      refresh();
      onBooked?.();
    } catch (err) {
      setError(err instanceof TypeError ? 'Connexion interrompue. Vérifiez votre agenda.' : err.message);
    } finally { setBusy(false); }
  }
  if (done) return <div className="cal-success" role="status">
    <Icon name="calendar-check" size={28} />Rendez-vous confirmé le {when(done)}.
    <Link to="/agenda">Voir mon agenda</Link>
  </div>;
  if (error || offline) return <div role="alert" className="cal-success">{error || 'Horaires indisponibles. Vérifiez votre connexion.'}
    <button onClick={() => {setError(''); choose(null); setSlots(null); window.dispatchEvent(new Event('availabilitychange'));}}>Actualiser les créneaux</button>
  </div>;
  if (!slots) return <p role="status">Chargement des horaires…</p>;
  if (!slots.length) return <p role="status">Aucun créneau disponible pour le moment. {replace ? 'Votre rendez-vous actuel reste confirmé.' : 'Écrivez au médecin pour connaître ses prochaines disponibilités.'}</p>;
  return <div className="cal-booking">
    {notice}
    <Calendar key={current.getFullYear() + '-' + current.getMonth()} slots={slots} value={current} booking onChange={date => { if (!busy) {setDay(date); choose(null);} }} />
    <strong>{longDay(current)}</strong>
    <div className="cal-times">
      {slots.filter(s => localDay(new Date(s.start)) === localDay(current)).map(slot =>
        <button key={slot.id} disabled={busy} aria-pressed={chosen?.id === slot.id} onClick={() => choose(slot.id)}>{time(new Date(slot.start))}</button>)}
    </div>
    {!user ? <Link className="cal-primary" to="/login" state={{returnTo:'/medecin/praticien-'+doctorId, mode:'book', slot: chosen?.id}}>Se connecter pour réserver</Link> :
      chosen && <div className="cal-review">
        <p>{replace ? 'Remplacer le rendez-vous du ' + when(replace.start) + ' par le ' : 'Rendez-vous le '}{when(chosen.start)}. Le médecin sera prévenu.</p>
        <button className="cal-primary" disabled={busy} onClick={confirm}>{busy ? 'Confirmation…' : replace ? 'Confirmer le changement' : 'Confirmer le rendez-vous'}</button>
      </div>}
  </div>;
}
