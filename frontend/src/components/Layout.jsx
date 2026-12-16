import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { useAuth, roleLabels, dashboardPath } from '../auth';
import { Icon, Avatar, PortraitPicker } from './ui';
import { api } from '../api';
import { ContactsContext } from './useContacts';
import './Workspace.css';

const menus = {
  doctor: [
    ['/patients', 'users', 'Mes patients'],
    ['/ai', 'clipboard-check', 'Affectation des examens'],
    ['/documents', 'file-text', 'Documents'],
    ['/ordonnances', 'pill', 'Ordonnances'],
    ['/agenda', 'calendar', 'Mes rendez-vous'],
    ['/contacts', 'bell', 'Échanges patients'],
    ['/messages', 'chat', 'Entre médecins'],
  ],
  patient: [
    ['/agenda', 'calendar', 'Mes rendez-vous'],
    ['/contacts', 'bell', 'Mes échanges'],
    ['/medecins', 'stethoscope', 'Trouver un médecin'],
    ['/comment-ca-marche', 'video', 'Guide de consultation'],
    ['/verifier-medicament', 'qr-code', 'Médicaments · Démo'],
    ['/blog', 'file-text', 'Blog santé'],
  ],
  admin: [
    ['/admin/users', 'users', 'Utilisateurs'],
    ['/impact', 'globe', 'Statistiques d’impact'],
  ],
  doctor_pending: [['/legal/charte-ia', 'file-text', 'Charte IA']],
};

const spaces = {
  doctor: 'Espace médecin', admin: 'Administration',
  patient: 'Espace patient', doctor_pending: 'Ma candidature',
};

export const ExamsContext = createContext(null);

function Navigation({ close }) {
  const { user, logout, updateAvatar } = useAuth();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(false);
  async function changeAvatar(value) {
    setSaving(true);
    setError(false);
    try { await updateAvatar(value); }
    catch { setError(true); }
    finally { setSaving(false); }
  }
  const items = [[dashboardPath[user.role], 'grid', 'Tableau de bord'], ...menus[user.role]];
  return <>
    <div className="ws-row">
      <Link className="ws-brand" to="/"><Icon name="shield-check" size={25} /> Med’in Africa</Link>
      {close && <button onClick={close} aria-label="Fermer le menu"><Icon name="close" /></button>}
    </div>
    <nav aria-label={spaces[user.role]}>
      <b>{spaces[user.role]}</b>
      {items.map(([path, icon, label]) => (
        <NavLink key={path} to={path} end={path === dashboardPath[user.role]} onClick={close}>
          <Icon name={icon} size={18} />{label}
        </NavLink>
      ))}
    </nav>
    <div className="ws-profile">
      <div className="ws-row"><Avatar name={user.full_name} role={user.role} gender={user.avatar_gender} variant={user.avatar_variant} accent={user.avatar_accent} size={44} />
        <div><strong>{user.full_name}</strong><small>{user.specialty || roleLabels[user.role]}</small></div>
      </div>
      <details>
        <summary>Modifier mon avatar</summary>
        <PortraitPicker role={user.role} value={user} name={user.full_name} disabled={saving} onChange={changeAvatar} />
        {error && <p role="alert">Enregistrement impossible.</p>}
      </details>
      <button onClick={logout}><Icon name="arrow-left" size={17} />Se déconnecter</button>
    </div>
  </>;
}

export default function Layout({ children }) {
  const { user } = useAuth();
  const contacts = useContext(ContactsContext);
  const { pathname } = useLocation();
  const menu = useRef(null);
  const [assigned, setAssigned] = useState(null);
  const [reload, setReload] = useState(0);
  const title = menus[user.role].find(([url]) => pathname === url || pathname.startsWith(url + '/'))?.[2];
  const pending = assigned && assigned.filter(exam => exam.status !== 'done');

  useEffect(() => {
    menu.current.close();
  }, [pathname]);

  useEffect(() => {
    if (user.role !== 'doctor') return;
    let active = true;
    api.myAssigned().then(list => { if (active) setAssigned(list); })
      .catch(() => { if (active) setAssigned(false); });
    return () => { active = false; };
  }, [user.id, user.role, pathname, reload]);

  return (
    <div className="workspace">
      <aside className="ws-sidebar"><Navigation /></aside>
      <dialog className="ws-drawer" ref={menu} aria-label="Menu" onClick={e => {
        if (e.target === menu.current) menu.current.close();
      }}>
        <div><Navigation close={() => menu.current.close()} /></div>
      </dialog>
      <div className="ws-main">
        <header className="ws-bar">
          <button aria-label="Ouvrir le menu" aria-haspopup="dialog" onClick={() => menu.current.showModal()}><Icon name="menu" /></button>
          <h1>{title || spaces[user.role]}</h1>
          <div className="ws-tools">
            {['patient','doctor'].includes(user.role) && <Link to="/contacts" className="care-bell"
              aria-label={'Notifications, ' + contacts.count + ' non lues'} title="Demandes et messages">
              <Icon name="bell" size={20} />{contacts.count > 0 && <b>{contacts.count}</b>}
            </Link>}
            {user.role === 'doctor' && <Link to="/medecin#examens" aria-label="Mes examens" title="Mes examens">
              <Icon name="clipboard-check" size={18} />{pending?.length || ''}
            </Link>}
            <Link to="/" aria-label="Accueil du site"><Icon name="home" size={18} /><span>Accueil du site</span></Link>
          </div>
        </header>
        <main className="content">
          <ExamsContext.Provider value={{ pending, retry: () => setReload(v => v + 1) }}>
            {children}
          </ExamsContext.Provider>
        </main>
      </div>
    </div>
  );
}
