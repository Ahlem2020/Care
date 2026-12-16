import { useSearchParams, Link } from 'react-router-dom';
import { useState } from 'react';
import { PublicHeader, PublicFooter } from '../components/PublicChrome';
import { Icon } from '../components/ui';
import { useAuth, dashboardPath } from '../auth';
import patient from '../assets/appel.webp';
import doctor from '../assets/medecin.webp';

const patientSteps = [
  ['Trouvez un médecin', 'Choisissez une spécialité, un pays ou une langue dans l’annuaire. Ouvrez une fiche pour découvrir le parcours du médecin. Les profils du pilote sont des exemples.', '/medecins', 'Explorer l’annuaire'],
  ['Créez votre espace', 'Renseignez votre nom, votre adresse e-mail et un mot de passe. Votre portrait reste facultatif. Une fois connecté, retrouvez vos outils dans votre espace personnel.', '/register', 'Créer mon compte'],
  ['Préparez votre échange', 'Notez ce qui vous amène, depuis quand et les questions que vous souhaitez poser. Gardez vos documents à portée de main. Choisissez un endroit calme où vous pouvez parler librement.'],
  ['Découvrez la téléconsultation', 'Dans la démonstration, passez de la vidéo à l’audio pour voir comment adapter l’appel à votre connexion. Cet aperçu ne réserve aucun rendez-vous et ne vous met pas en relation avec un médecin.', '/#parcours', 'Essayer la démo'],
];
const doctorSteps = [
  ['Présentez votre activité', 'Commencez votre candidature avec vos coordonnées professionnelles, votre spécialité et vos langues de consultation.', '/je-suis-medecin', 'Commencer ma candidature'],
  ['Préparez vos justificatifs', 'Rassemblez les pièces demandées pendant l’inscription. Vérifiez que vos coordonnées et les informations sur vos documents concordent.'],
  ['Envoyez votre candidature', 'Relisez vos informations avant l’envoi. L’équipe examine votre dossier avant de vous donner accès à l’espace médecin.'],
  ['Découvrez les outils du médecin', 'Après validation, connectez-vous pour accéder à votre espace. Les suggestions de l’assistant IA restent sous votre responsabilité. Vous décidez de leur utilisation.', '/legal/charte-ia', 'Lire la charte IA'],
];

function Steps({ doctorView }) {
  const [active, setActive] = useState(0);
  const { user } = useAuth();
  const steps = doctorView ? doctorSteps : patientSteps;
  return <section className="ml-wrap guide-body">
    <div>
      <div className="ml-label"><i /> {doctorView ? 'Parcours médecin' : 'Parcours patient'}</div>
      <h2>{doctorView ? 'Rejoindre le réseau' : 'Ma première consultation'}</h2>
      {steps.map(([title, description, to, action], index) => {
        const open = active === index;
        const account = user && to === '/register';
        return <div className="guide-step" key={title}>
          <h3><button aria-expanded={open} aria-controls={'step-' + index} onClick={() => setActive(open ? -1 : index)}>
            <span>0{index + 1}</span>{title}<Icon name="chevron-down" size={21} />
          </button></h3>
          <div id={'step-' + index} hidden={!open}>
            <p>{description}</p>
            {to && <Link className="ml-more" to={account ? dashboardPath[user.role] : to}>
              {account ? 'Mon espace' : action} <Icon name="arrow-right" size={18} />
            </Link>}
          </div>
        </div>;
      })}
    </div>
    <aside className="guide-note">
      <Icon name={doctorView ? 'shield-check' : 'video'} size={40} />
      <h2>{doctorView ? 'Avec l’accord du patient' : 'Connexion limitée ?'}</h2>
      <p>{doctorView ? 'Expliquez le rôle de l’assistant et recueillez le consentement du patient avant de l’utiliser.' : 'Essayez le mode audio de la démo. Fermer les autres applications et brancher des écouteurs peut aussi faciliter l’échange.'}</p>
      <Link className="ml-button" to={doctorView ? '/legal/confidentialite' : '/#parcours'}>
        {doctorView ? 'Confidentialité' : 'Tester l’appel'} <Icon name="arrow-right" size={17} />
      </Link>
    </aside>
  </section>;
}

export default function HowItWorks() {
  const [params, setParams] = useSearchParams();
  const doctorView = params.get('parcours') === 'medecin';
  return <div className="public-home edition">
    <PublicHeader />
    <main id="main-content">
      <section className="guide-intro">
        <div className="ml-wrap edition-split">
          <div>
            <div className="ml-label"><i /> Le guide Med’in Africa</div>
            <h1>Comment<br />ça marche<span> ?</span></h1>
            <p>Découvrez les étapes de la téléconsultation solidaire, côté patient ou côté médecin.</p>
            <div className="guide-options" role="group" aria-label="Choisir mon parcours">
              <button aria-pressed={!doctorView} onClick={() => setParams({})}><Icon name="user" size={19} /> Patient</button>
              <button aria-pressed={doctorView} onClick={() => setParams({ parcours: 'medecin' })}><Icon name="stethoscope" size={19} /> Médecin</button>
            </div>
          </div>
          <div className="guide-picture">
            <img key={String(doctorView)} src={doctorView ? doctor : patient} alt="" />
            <svg aria-hidden="true" viewBox="0 0 220 106"><path d="M5 65H55L70 44 86 78 109 8 127 99 145 52 154 65H215" /></svg>
          </div>
        </div>
      </section>
      <Steps key={String(doctorView)} doctorView={doctorView} />
      <section className="edition-banner"><div className="ml-wrap">
        <h2>Qui peut accéder à mes données ?</h2>
        <Link className="ml-button" to="/legal/confidentialite">Lire la politique de confidentialité <Icon name="arrow-right" size={17} /></Link>
      </div></section>
    </main>
    <PublicFooter />
  </div>;
}
