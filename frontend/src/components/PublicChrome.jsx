import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { useAuth, dashboardPath } from '../auth';
import { Icon } from './ui';
import './PublicChrome.css';

const LogoMark = ({ className = 'lp-logo-icon' }) => (
  <svg className={className} viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <path fill="currentColor" d="M16 1a11 11 0 0 0-11 11c0 7 11 19 11 19s11-12 11-19A11 11 0 0 0 16 1Z" />
    <path stroke="white" strokeWidth="3" d="M16 6v12m-6-6h12" />
  </svg>
);

export function PublicHeader() {
  const { user } = useAuth();
  const accountLink = dashboardPath[user?.role] || '/login';
  const accountText = user ? 'Mon espace' : 'Connexion';
  const [mobileOpen, setMobileOpen] = useState(false);
  const trigger = useRef(null);
  const location = useLocation();
  useEffect(() => { setMobileOpen(false); }, [location.pathname]);
  useEffect(() => {
    const close = event => {
      if (event.key === 'Escape' && mobileOpen) {
        setMobileOpen(false);
        trigger.current?.focus();
      }
    };
    document.addEventListener('keydown', close);
    return () => document.removeEventListener('keydown', close);
  }, [mobileOpen]);
  return <><a href="#main-content" className="skip-link">Aller au contenu principal</a>
      <header className="lp-nav no-print" role="banner">
        <div className="container lp-nav-inner">
          <NavLink to="/" className="lp-logo" aria-label="Med'in Africa - Accueil">
            <LogoMark />
            <span className="lp-logo-text">Med’in <b>Africa</b></span>
          </NavLink>

          <nav className="lp-links" aria-label="Navigation principale">
            <NavLink to="/medecins" className="lp-link">Annuaire</NavLink>
            <NavLink to="/verifier-medicament" className="lp-link">Vérifier un médicament</NavLink>
            <NavLink to="/comment-ca-marche" className="lp-link">Comment ça marche</NavLink>
            <NavLink to="/impact" className="lp-link">Impact</NavLink>
          </nav>

          <div className="lp-nav-ctas">
            <NavLink to={accountLink} className="btn btn-ghost">{accountText}</NavLink>
            <NavLink to="/don" className="home-donate">Faire un don <Icon name="arrow-right" size={16} /></NavLink>
          </div>

          <button ref={trigger} className="lp-hamburger" aria-label={mobileOpen ? 'Fermer le menu' : 'Ouvrir le menu'} aria-expanded={mobileOpen} aria-controls="mobile-menu" onClick={() => setMobileOpen((v) => !v)}>
            <span aria-hidden="true"></span><span aria-hidden="true"></span><span aria-hidden="true"></span>
          </button>
        </div>

        <div onClick={e => { if (e.target.closest("a")) setMobileOpen(false); }} id="mobile-menu" className={`lp-mobile-menu${mobileOpen ? ' open' : ''}`} role="navigation" aria-label="Menu mobile">
          <NavLink to="/medecins" className="lp-mobile-link">Annuaire des médecins</NavLink>
          <NavLink to="/verifier-medicament" className="lp-mobile-link">Vérifier un médicament</NavLink>
          <NavLink to="/comment-ca-marche" className="lp-mobile-link">Comment ça marche</NavLink>
          <NavLink to="/impact" className="lp-mobile-link">Impact & transparence</NavLink>
          <NavLink to="/blog" className="lp-mobile-link">Blog santé</NavLink>
          <NavLink to="/partenaires" className="lp-mobile-link">Partenaires & bailleurs</NavLink>
          <NavLink to="/don" className="lp-mobile-link">Faire un don</NavLink>
          <div className="lp-mobile-ctas">
            <NavLink to={accountLink} className="btn btn-secondary">{accountText}</NavLink>
            <NavLink to="/je-suis-medecin" className="btn btn-primary">Je suis médecin</NavLink>
          </div>
        </div>
      </header>
  </>;
}

export function PublicFooter() {
  return (
      <footer className="lp-footer no-print" role="contentinfo">
        <div className="container">
          <div className="lp-footer-grid">
            <div className="lp-footer-brand">
              <Link to="/" className="lp-logo lp-footer-logo" aria-label="Med'in Africa - Accueil">
                <LogoMark />
                <span className="lp-logo-text">Med’in <b>Africa</b></span>
              </Link>
              <p>Téléconsultation gratuite, médecin dans la boucle, IA éthique. Pour une santé accessible en Afrique francophone.</p>
              <Link to="/don" className="lp-footer-action">Soutenir le projet <Icon name="arrow-right" size={16} /></Link>
            </div>
            <nav className="lp-footer-nav" aria-label="Navigation du pied de page">
              <div className="lp-footer-col">
                <h4>Plateforme</h4>
                <ul>
                  <li><Link to="/medecins">Annuaire des médecins</Link></li>
                  <li><Link to="/verifier-medicament">Vérifier un médicament</Link></li>
                  <li><Link to="/je-suis-medecin">Devenir médecin</Link></li>
                  <li><Link to="/comment-ca-marche">Comment ça marche</Link></li>
                </ul>
              </div>
              <div className="lp-footer-col">
                <h4>Transparence</h4>
                <ul>
                  <li><Link to="/impact">Tableau de bord d'impact</Link></li>
                  <li><Link to="/partenaires">Partenaires & bailleurs</Link></li>
                  <li><Link to="/don">Faire un don</Link></li>
                  <li><Link to="/blog">Blog santé</Link></li>
                </ul>
              </div>
              <div className="lp-footer-col">
                <h4>Légal</h4>
                <ul>
                  <li><Link to="/legal/mentions">Mentions légales</Link></li>
                  <li><Link to="/legal/confidentialite">Confidentialité</Link></li>
                  <li><Link to="/legal/cgu">CGU</Link></li>
                  <li><Link to="/legal/charte-ia">Charte IA</Link></li>
                </ul>
              </div>
              <div className="lp-footer-col">
                <h4>Contact</h4>
                <address className="lp-footer-address">
                  <p>Association Med'in Africa</p>
                  <p>Siège : Paris, France</p>
                  <p>Opérations : Pays pilotes</p>
                  <p><a href="mailto:contact@medinafrica.org">contact@medinafrica.org</a></p>
                </address>
              </div>
            </nav>
          </div>
          <div className="lp-footer-bottom">
            <p>© {new Date().getFullYear()} Med’in Africa</p>
            <a href="#main-content">Retour en haut</a>
          </div>
        </div>
      </footer>
  );
}
