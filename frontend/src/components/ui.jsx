// Lightweight inline-SVG icon set + UI helpers
const S = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round' };

export const Icon = ({ name, size = 18 }) => {
  const p = { width: size, height: size, viewBox: '0 0 24 24', ...S };
  switch (name) {
    case 'grid':    return <svg {...p}><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>;
    case 'card':    return <svg {...p}><rect x="2.5" y="5" width="19" height="14" rx="2.5"/><path d="M2.5 9.5h19"/></svg>;
    case 'user':    return <svg {...p}><circle cx="12" cy="8" r="3.5"/><path d="M5 20c0-3.5 3-6 7-6s7 2.5 7 6"/></svg>;
    case 'users':   return <svg {...p}><circle cx="9" cy="8" r="3"/><path d="M3 20c0-3 2.6-5 6-5s6 2 6 5"/><path d="M16 5.5a3 3 0 0 1 0 5.8M21 20c0-2.4-1.5-4.2-4-4.8"/></svg>;
    case 'shield':  return <svg {...p}><path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6z"/><path d="M9.5 12l2 2 3.5-4"/></svg>;
    case 'spark':   return <svg {...p}><path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5L18 18M18 6l-2.5 2.5M8.5 15.5L6 18"/><circle cx="12" cy="12" r="2.5"/></svg>;
    case 'chat':    return <svg {...p}><path d="M4 5h16v11H9l-4 3.5V16H4z"/></svg>;
    case 'rx':      return <svg {...p}><path d="M6 4h5a3 3 0 0 1 0 6H6zM6 10v10M6 10h4M13 14l6 6M19 14l-6 6"/></svg>;
    case 'bell':    return <svg {...p}><path d="M6 9a6 6 0 0 1 12 0c0 5 2 6 2 6H4s2-1 2-6"/><path d="M10 19a2 2 0 0 0 4 0"/></svg>;
    case 'plus':    return <svg {...p} strokeWidth="2"><path d="M12 5v14M5 12h14"/></svg>;
    case 'up':      return <svg {...p}><path d="M12 16V6M8 10l4-4 4 4"/><path d="M5 18h14"/></svg>;
    case 'check':   return <svg {...p} strokeWidth="2"><path d="M5 12l4 4L19 7"/></svg>;
    case 'send':    return <svg {...p}><path d="M4 12l16-7-7 16-2-6-7-3z"/></svg>;
    case 'logout':  return <svg {...p}><path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3M10 17l5-5-5-5M15 12H3"/></svg>;
    case 'back':    return <svg {...p}><path d="M15 6l-6 6 6 6"/></svg>;
    case 'doc':     return <svg {...p}><path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5"/></svg>;
    case 'search':  return <svg {...p}><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/></svg>;
    case 'close':   return <svg {...p} strokeWidth="2"><path d="M18 6L6 18M6 6l12 12"/></svg>;
    case 'filter':  return <svg {...p}><path d="M3 5h18M7 12h10M10 19h4"/></svg>;
    case 'eye':     return <svg {...p}><path d="M1 12S5 5 12 5s11 7 11 7-4 7-11 7S1 12 1 12z"/><circle cx="12" cy="12" r="2.5"/></svg>;
    case 'calendar':return <svg {...p}><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M3 9h18M8 2v3M16 2v3"/></svg>;
    case 'stethoscope': return <svg {...p}><path d="M5 4h2a1 1 0 0 1 1 1v6a6 6 0 0 0 12 0V5a1 1 0 0 1 1-1h2"/><path d="M7 4a1 1 0 0 0-2 0v2a1 1 0 0 0 2 0V4zM17 4a1 1 0 0 0-2 0v2a1 1 0 0 0 2 0V4z"/><circle cx="17" cy="17" r="3"/></svg>;
    case 'arrow-up': return <svg {...p} strokeWidth="2"><path d="M12 19V5M5 12l7-7 7 7"/></svg>;
    case 'more':    return <svg {...p}><circle cx="12" cy="5" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="12" cy="19" r="1"/></svg>;
    case 'wallet':  return <svg {...p}><rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 3l-4 4-4-4"/><circle cx="16" cy="14" r="1.5" fill="currentColor" stroke="none"/></svg>;
    case 'star':    return <svg {...p}><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>;
    case 'zap':     return <svg {...p}><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>;
    case 'globe':   return <svg {...p}><circle cx="12" cy="12" r="9"/><path d="M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>;
    case 'lock':    return <svg {...p}><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>;
    case 'trend':   return <svg {...p}><polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/></svg>;
    case 'activity':return <svg {...p}><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>;
    case 'phone':   return <svg {...p}><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07A19.5 19.5 0 0 1 4.69 13.6 19.79 19.79 0 0 1 1.6 5a2 2 0 0 1 1.99-2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L7.91 10.09a16 16 0 0 0 6 6l.92-.92a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 17.5z"/></svg>;
    default: return null;
  }
};

export const initials = (name = '') =>
  name.replace(/^Dr\.?\s*/i, '').split(/\s+/).slice(0, 2).map((w) => w[0] || '').join('').toUpperCase();

const COLORS = [
  '#5B7FFF', '#7C3AED', '#16A34A', '#D97706',
  '#0284C7', '#BE185D', '#0E7490', '#92400E',
];
export const colorFor = (key = '') =>
  COLORS[[...String(key)].reduce((a, c) => a + c.charCodeAt(0), 0) % COLORS.length];

export const Avatar = ({ name, size = 34, bg }) => (
  <span
    className="av"
    style={{ width: size, height: size, background: bg || colorFor(name), fontSize: Math.round(size * 0.37) }}
  >
    {initials(name)}
  </span>
);

const CHIP = {
  active:      ['c-act',   'Actif'],
  in_progress: ['c-act',   'En cours'],
  done:        ['c-ok',    'Validé'],
  to_do:       ['c-wait',  'À faire'],
  stable:      ['c-ok',    'Stable'],
  exam:        ['c-wait',  'Examen à faire'],
  trial:       ['c-wait',  'Essai'],
  expiring:    ['c-warn',  'Expire bientôt'],
  expired:     ['c-off',   'Expiré'],
  indexed:     ['c-ok',    'Indexé'],
  pending:     ['c-draft', 'En attente'],
  review:      ['c-warn',  'À vérifier'],
};

export const StatusChip = ({ value, label }) => {
  const [cls, txt] = CHIP[value] || ['c-off', label || value];
  return (
    <span className={`chip ${cls}`}>
      <span className="sd" />
      {label || txt}
    </span>
  );
};
