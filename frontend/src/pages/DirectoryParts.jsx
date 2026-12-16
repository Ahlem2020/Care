import { useCallback, useState } from 'react';
import { api } from '../api';
import { DoctorAvatar, Icon } from '../components/ui';
import { useAvailability } from '../components/useAvailability';
import './Directory.css';

const regions = new Intl.DisplayNames(['fr'], { type: 'region' });

export function useDirectory() {

  const [rows, setRows] = useState(null);
  const [failed, setFailed] = useState(false);
  const receive = useCallback(data => {
    setFailed(false);
    setRows(data.map(d => ({
      ...d, slug: 'praticien-' + d.id, country: d.country && regions.of(d.country.toUpperCase()),
      specialties: d.specialty ? [d.specialty] : [],
    })));
  }, []);
  const fail = useCallback(() => {
    setFailed(true);
    setRows(old => old?.map(d => ({...d, next: null, stale:true})) ?? null);
  }, []);
  useAvailability(api.directory, receive, fail);
  const loading = failed ? <div className="find-state" role="alert">Annuaire indisponible. <button onClick={() => window.dispatchEvent(new Event('availabilitychange'))}>Réessayer</button></div>
    : <div className="find-state" role="status">Chargement des profils…</div>;
  return { rows, loading };
}

export function Portrait({ doctor, size }) {
  return <DoctorAvatar name={doctor.name} gender={doctor.gender} size={size} src={doctor.avatar}
    variant={doctor.variant} accent={doctor.accent} />;
}

export function DoctorFacts({ doctor }) {
  const location = [doctor.city, doctor.country].filter(Boolean).join(', ');
  return <ul className="find-facts">
    {location && <li><Icon name="map-pin" size={17} />{location}</li>}
    {!!doctor.languages.length && <li><Icon name="languages" size={17} />{doctor.languages.join(' · ')}</li>}
    {!doctor.preview && !doctor.next && <li><Icon name="calendar" size={17} />{doctor.stale ? 'Horaires à actualiser' : 'Aucun créneau disponible'}</li>}
    {doctor.next && <li><Icon name="calendar" size={17} />Prochain créneau · {new Date(doctor.next).toLocaleString('fr-FR',{dateStyle:'short',timeStyle:'short'})}</li>}
    <li><Icon name="chat" size={17} />{doctor.preview ? 'Profil illustratif' : 'Messagerie et demande de suivi'}</li>
  </ul>;
}
