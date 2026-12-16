import { useContext, useRef, useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { dashboardPath, useAuth } from '../auth';
import { ContactsContext } from './useContacts';
import { Icon } from './ui';
import '../pages/Landing.css';
import './PublicChrome.css';

function Brand() {
  return <Link to="/" className="ml-brand"><Icon name="shield-check" size={29} />Med'in Africa</Link>;
}

export function PublicHeader({ landing = false }) {
  const { user } = useAuth();
  const { count } = useContext(ContactsContext);
  const [open, setOpen] = useState(false);
  const toggle = useRef(null);
  return <>
    {!landing && <div id="accueil" />}
    <a href="#main-content" className="skip-link">Aller au contenu principal</a>
    <header className="ml-nav no-print" onKeyDown={event => {
    if (event.key === 'Escape' && open) { setOpen(false); toggle.current.focus(); }
  }} onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false); }}>
    <div className="ml-wrap">
      <Brand />
      <button className="ml-menu" ref={toggle} aria-controls="ml-links" aria-expanded={open}
        aria-label="Menu" onClick={() => setOpen(!open)}><Icon name={open ? 'close' : 'menu'} /></button>
      <nav id="ml-links" aria-label="Navigation principale" data-open={open} data-lenis-prevent onClick={() => setOpen(false)}>
        <NavLink to="/medecins">Annuaire</NavLink>
        <NavLink to="/comment-ca-marche">Comment ça marche</NavLink>
        {landing ? <a href="#parcours">Essayer la démo</a> : <NavLink to="/verifier-medicament">Médicaments</NavLink>}
        <NavLink to="/blog">Blog santé</NavLink>
        <NavLink to="/je-suis-medecin">Je suis médecin</NavLink>
      </nav>
      {count > 0 && <Link className="public-inbox" to="/contacts" aria-label={count + ' notifications non lues'}>
        <Icon name="bell" size={18} /><b>{count}</b>
      </Link>}
      <Link to={dashboardPath[user?.role] || '/login'} className="ml-button"><Icon name="user" size={17} />{user ? 'Mon espace' : 'Connexion'}</Link>
    </div>
    <div className="ml-progress" aria-hidden="true" />
  </header></>;
}

export function PublicFooter() {
  const { user } = useAuth();
  return <footer className="ml-foot no-print">
        <div className="ml-wrap">
          <div><Brand /><p>La téléconsultation solidaire en Afrique francophone.</p><a href="mailto:contact@medinafrica.org">contact@medinafrica.org</a><a className="ml-more" href="#accueil">Retour en haut ↑</a></div>
          <div>
            <b>Plateforme</b>
            <Link to="/medecins">Annuaire des médecins</Link>
            <Link to="/verifier-medicament">Vérifier un médicament</Link>
            <Link to="/je-suis-medecin">Devenir médecin</Link>
            <Link to="/comment-ca-marche">Comment ça marche</Link>
          </div>
          <div>
            <b>Association</b>
            {user?.role === 'admin' && <Link to="/impact">Impact (admin)</Link>}
            <Link to="/partenaires">Partenaires</Link>
            <Link to="/blog">Blog santé</Link>
            <Link to="/don">Faire un don</Link>
          </div>
          <div>
            <b>Informations légales</b>
            <Link to="/legal/mentions">Mentions légales</Link>
            <Link to="/legal/confidentialite">Confidentialité</Link>
            <Link to="/legal/cgu">CGU</Link>
            <Link to="/legal/charte-ia">Charte IA</Link>
            <Link to="/legal/cookies">Cookies</Link>
          </div>
        </div>
      </footer>;
}

export function PublicIntro({ label, title, cover, children }) {
  return <div className="info-intro">
    <div className="ml-wrap">
      <div>
        <div className="ml-label"><i /> {label}</div>
        <h1>{title}</h1>
        <p>{children}</p>
      </div>
      <img src={cover} alt="" />
    </div>
  </div>;
}
