import { useParams, useLocation, Link } from 'react-router-dom';
import { PublicHeader, PublicFooter } from '../components/PublicChrome';
import { Avatar, Icon } from '../components/ui';
import { DEMO_DOCTORS } from '../data/doctors';
import './Directory.css';

export default function DoctorProfile() {
  const { slug } = useParams();
  const location = useLocation();
  const doctor = DEMO_DOCTORS.find(item => item.slug === slug);
  const query = location.state?.directorySearch;
  return (
    <div className="public-home physician-page">
      <PublicHeader />
      <main id="main-content" className="physician-content">
        <Link className="directory-home" to={query ? `/medecins?${query}` : '/medecins'}>← Retour à l’annuaire</Link>
        {doctor ? <>
          <p className="demo-notice">Profil de démonstration</p>
          <div className="physician-heading">
            <Avatar name={doctor.name} size={88} />
            <div><h1>{doctor.name}</h1><p>{doctor.specialties.join(' · ')}</p></div>
          </div>
          <div className="physician-columns">
            <section>
              <h2>À propos</h2><p>{doctor.bio}</p>
              <dl className="physician-details">
                <div><dt>Lieu d’exercice</dt><dd>{doctor.city}, {doctor.country}</dd></div>
                <div><dt>Langues parlées</dt><dd>{doctor.languages.join(', ')}</dd></div>
                <div><dt>Diplômes et inscription à l’Ordre</dt><dd>Justificatifs à renseigner pour la publication du profil.</dd></div>
              </dl>
            </section>
            <aside className="physician-booking">
              <Icon name="calendar" size={28} />
              <h2>Votre consultation</h2>
              <p>La réservation sera proposée à l’ouverture du pilote. Ce profil permet de découvrir le parcours.</p>
              <Link className="btn btn-primary" to="/comment-ca-marche">Découvrir le parcours</Link>
              <Link to="/medecins">Explorer les autres profils</Link>
            </aside>
          </div>
        </> : <section className="physician-missing"><h1>Profil introuvable</h1><p>Retrouvez les profils disponibles dans l’annuaire.</p><Link className="btn btn-primary" to="/medecins">Voir les médecins</Link></section>}
      </main>
      <PublicFooter />
    </div>
  );
}
