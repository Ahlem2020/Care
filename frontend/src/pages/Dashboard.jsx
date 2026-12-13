import { Link } from 'react-router-dom';
import { useAuth } from '../auth';
import { Icon } from '../components/ui';

const ACTIONS = {
  patient: [
    { to: '/medecins', icon: 'users', title: 'Trouver un médecin', detail: 'Parcourez les profils et choisissez un praticien.', action: 'Ouvrir l’annuaire' },
    { to: '/verifier-medicament', icon: 'qr-code', title: 'Vérifier un médicament', detail: 'Utilisez le code de votre boîte pour vérifier un médicament.', action: 'Vérifier un code' },
  ],
  doctor: [
    { to: '/patients', icon: 'users', title: 'Mes patients', detail: 'Consultez et gérez les dossiers de vos patients.', action: 'Ouvrir les patients' },
    { to: '/ai', icon: 'spark', title: 'Affectation IA', detail: 'Retrouvez les examens à examiner et à orienter.', action: 'Voir les examens' },
  ],
};

export default function Dashboard() {
  const { user } = useAuth();

  if (user?.role === 'doctor_pending') {
    return (
      <>
        <div className="secthead"><h2>Candidature médecin</h2></div>
        <div className="card">
          <div className="cb">
            <p>Votre accès professionnel est en attente de validation de votre dossier.</p>
          </div>
        </div>
      </>
    );
  }

  const isDoctor = user?.role === 'doctor';
  const actions = ACTIONS[isDoctor ? 'doctor' : 'patient'];

  return (
    <>
      <div className="secthead">
        <h2>{isDoctor ? 'Espace médecin' : 'Votre espace santé'}</h2>
      </div>
      <div className="grid2">
        {actions.map(({ to, icon, title, detail, action }) => (
          <Link className="card" to={to} key={to}>
            <div className="ch">
              <Icon name={icon} size={18} />
              <h3>{title}</h3>
            </div>
            <div className="cb">
              <p>{detail}</p>
              <span className="home-service-action">{action}<Icon name="arrow-right" size={16} /></span>
            </div>
          </Link>
        ))}
      </div>
    </>
  );
}
