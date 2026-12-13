import { useState, useEffect, useRef } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth';
import { Icon, Avatar } from './ui';
import { api } from '../api';

const ADMIN_NAV = [
  { to: '/admin',             icon: 'grid',    label: 'Tableau de bord', exact: true },
  { to: '/admin/subscribers', icon: 'card',    label: 'Abonnés' },
  { to: '/admin/users',       icon: 'users',   label: 'Utilisateurs' },
  { to: '/admin/insurance',   icon: 'shield',  label: 'Assurances' },
  { to: '/admin/wallet',      icon: 'wallet',  label: 'Portefeuille' },
];

const DOCTOR_NAV = [
  { to: '/patients',     icon: 'users',    label: 'Mes patients' },
  { to: '/ai',           icon: 'spark',    label: 'Affectation IA' },
  { to: '/documents',    icon: 'doc',      label: 'Documents' },
  { to: '/ordonnances',  icon: 'rx',       label: 'Ordonnances' },
  { to: '/messages',     icon: 'chat',     label: 'Messagerie' },
  { to: '/subscription', icon: 'card',     label: 'Mon abonnement' },
];

const PATIENT_NAV = [
  { to: '/espace-patient', icon: 'grid', label: 'Tableau de bord', exact: true },
  { to: '/medecins', icon: 'users', label: 'Trouver un médecin' },
  { to: '/verifier-medicament', icon: 'qr-code', label: 'Vérifier un médicament' },
];

const PENDING_NAV = [
  { to: '/candidature', icon: 'grid', label: 'Ma candidature', exact: true },
];

const TITLES = {
  '/espace-patient':     ['Tableau de bord',    'Votre espace santé'],
  '/candidature':        ['Candidature médecin', 'Validation de votre dossier'],
  '/admin':              ['Tableau de bord',    "Vue d'ensemble de la plateforme"],
  '/admin/subscribers':  ['Abonnés',            'Gestion des abonnements cabinets'],
  '/admin/users':        ['Utilisateurs',        'Médecins & comptes'],
  '/admin/insurance':    ['Assurances',          'Référentiel & documents CNAM'],
  '/admin/wallet':       ['Portefeuille',        'Revenus & transactions'],
  '/patients':           ['Mes patients',        'Dossiers médicaux'],
  '/ai':                 ['Affectation IA',      'Orientation intelligente des examens'],
  '/documents':          ['Documents médicaux',  'Certificats, arrêts de travail, attestations'],
  '/ordonnances':        ['Ordonnances',         'Modèles de prescription'],
  '/messages':           ['Messagerie',          'Échange temps réel entre confrères'],
  '/subscription':       ['Mon abonnement',      'Plans & historique de facturation'],
};

const STATUS_LABEL = { to_do: 'À faire', in_progress: 'En cours', done: 'Terminé' };

const PLAN_COLORS = {
  starter:    { bg: 'var(--color-accent-soft)',  color: 'var(--color-ink)' },
  pro:        { bg: 'var(--color-ground-alt)',   color: 'var(--color-ink-soft)' },
  enterprise: { bg: 'var(--color-ok-bg)',      color: 'var(--color-ok)' },
};

export default function Layout({ children }) {
  const { user, logout } = useAuth();
  const loc = useLocation();
  const nav = useNavigate();
  const [panelOpen, setPanelOpen] = useState(false);
  const [assigned, setAssigned]   = useState([]);
  const [mySub, setMySub]         = useState(null);
  const panelRef = useRef();

  const navItems = user?.role === 'admin'
    ? ADMIN_NAV
    : user?.role === 'patient'
      ? PATIENT_NAV
      : user?.role === 'doctor_pending'
        ? PENDING_NAV
        : DOCTOR_NAV;
  const workspaceLabel = user?.role === 'admin'
    ? 'Administration'
    : user?.role === 'patient'
      ? 'Espace patient'
      : user?.role === 'doctor_pending'
        ? 'Candidature médecin'
        : 'Espace médecin';
  const [title, sub] = TITLES[loc.pathname] || TITLES['/' + loc.pathname.split('/')[1]] || ['CareLink', ''];

  useEffect(() => {
    if (user?.role === 'doctor') {
      api.myAssigned().then(setAssigned).catch(() => {});
      api.mySubscription().then(setMySub).catch(() => {});
    }
  }, [user]);

  useEffect(() => {
    const handler = (e) => {
      if (panelRef.current && !panelRef.current.contains(e.target)) setPanelOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const unread = assigned.filter((e) => e.status === 'in_progress').length;
  const pendingExams = assigned.filter((e) => e.status === 'to_do' || e.status === 'in_progress').length;
  const planSlug = mySub?.plan?.slug;
  const planColors = PLAN_COLORS[planSlug] || PLAN_COLORS.starter;

  return (
    <div className="app">
      <aside className="side">
        {/* Brand */}
        <div className="brand" onClick={() => nav('/')} style={{ cursor: 'pointer' }}>
          <svg className="brand-icon" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><circle cx="16" cy="16" r="14" stroke="currentColor" strokeWidth="2"/><path d="M16 8v8M12 12h8M8 16h16" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/></svg>
          <div>
            <div className="brand-name">Med'in Africa</div>
            <div className="brand-sub">{workspaceLabel}</div>
          </div>
        </div>

        {/* Subscription badge (doctor only) */}
        {user?.role === 'doctor' && mySub && (
          <div
            onClick={() => nav('/subscription')}
            style={{
              margin: '0 10px 8px',
              background: planColors.bg,
              border: `1px solid ${planColors.color}30`,
              borderRadius: 'var(--radius-sm)',
              padding: '8px 12px',
              cursor: 'pointer',
              display: 'flex', alignItems: 'center', gap: 8,
            }}
          >
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 10, fontWeight: 700, color: planColors.color, textTransform: 'uppercase', letterSpacing: '.05em' }}>
                {mySub.status === 'trial' ? 'Essai gratuit' : `Plan ${mySub.plan?.name || '—'}`}
              </div>
              {mySub.expires_at && (
                <div style={{ fontSize: 10, color: 'var(--color-ink-muted)', marginTop: 1 }}>
                  {mySub.status === 'trial' ? 'Expire' : 'Renouvelle'} le{' '}
                  {new Date(mySub.expires_at).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })}
                </div>
              )}
            </div>
            {mySub.status === 'trial' && (
              <span style={{ fontSize: 10, fontWeight: 700, color: 'var(--color-warn)', background: 'var(--color-warn-bg)', padding: '2px 6px', borderRadius: 8 }}>
                Upgrade
              </span>
            )}
          </div>
        )}

        {/* Nav section label */}
        <div className="navlbl">
          {workspaceLabel}
        </div>

        {/* Navigation */}
        <nav className="nav">
          {navItems.map(({ to, icon, label, exact }) => (
            <NavLink
              key={to}
              to={to}
              end={!!exact}
              className={({ isActive }) => isActive ? 'active' : ''}
            >
              <span className="nav-ico"><Icon name={icon} size={17} /></span>
              {label}
              {to === '/ai' && pendingExams > 0 && (
                <span className="badge">{pendingExams}</span>
              )}
            </NavLink>
          ))}
        </nav>

        {/* User footer */}
        <div className="foot">
          <div className="user-row">
            <Avatar name={user?.full_name || 'U'} size={32} />
            <div className="u-info">
              <div className="u-name">{user?.full_name}</div>
              <div className="u-role">
                {user?.specialty || (user?.role === 'admin'
                  ? 'Administrateur'
                  : user?.role === 'patient'
                    ? 'Patient'
                    : user?.role === 'doctor_pending'
                      ? 'Candidature en attente'
                      : 'Médecin')}
              </div>
            </div>
            <button className="out-btn" onClick={logout} title="Se déconnecter">
              <Icon name="logout" size={16} />
            </button>
          </div>
        </div>
      </aside>

      <div className="main">
        <header className="top">
          <div>
            <h1>{title}</h1>
            <div className="sub">{sub}</div>
          </div>

          {/* Notification bell */}
          <div className="notif-wrap" ref={panelRef}>
            <button className="bell" title="Notifications" onClick={() => setPanelOpen((v) => !v)}>
              <Icon name="bell" size={17} />
              {unread > 0 && <span className="dot" />}
            </button>

            {panelOpen && (
              <div className="notif-panel">
                <div className="notif-hd">
                  <h4>Notifications</h4>
                  {unread > 0 && (
                    <span className="chip c-act" style={{ fontSize: 11 }}>
                      <span className="sd" />{unread} nouveau{unread > 1 ? 'x' : ''}
                    </span>
                  )}
                </div>
                {assigned.length === 0 ? (
                  <div className="notif-empty">
                    <Icon name="bell" size={22} style={{ opacity: .3, display: 'block', margin: '0 auto 8px' }} />
                    Aucun examen assigné
                  </div>
                ) : (
                  assigned.slice(0, 8).map((e) => (
                    <div className="notif-item" key={e.id}>
                      <div className={`notif-dot ${e.status === 'in_progress' ? 'blue' : e.status === 'done' ? 'green' : 'amber'}`}>
                        <Icon name="stethoscope" size={15} />
                      </div>
                      <div className="notif-body">
                        <b>{e.exam_type}</b>
                        <span>{e.specialty} · {STATUS_LABEL[e.status] || e.status}</span>
                      </div>
                    </div>
                  ))
                )}
                {assigned.length > 0 && (
                  <div style={{ padding: '10px 16px', borderTop: '1px solid var(--color-line)' }}>
                    <button
                      className="btn gh sm"
                      style={{ width: '100%', fontSize: 12 }}
                      onClick={() => { setPanelOpen(false); nav('/ai'); }}
                    >
                      Gérer les examens →
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </header>

        <div className="content">{children}</div>
      </div>
    </div>
  );
}
