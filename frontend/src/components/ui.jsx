import { useState } from 'react';
import portraits from '../assets/portraits.webp';
import portraits2 from '../assets/portraits-2.webp';
import portraits3 from '../assets/portraits-3.webp';
import portraits4 from '../assets/portraits-4.webp';

const sheets = [portraits, portraits2, portraits3, portraits4];

// Lightweight inline-SVG icon set + UI helpers for Med'in Africa
const S = { fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' };

export const Icon = ({ name, size = 24, className = '' }) => {
  const p = { width: size, height: size, viewBox: '0 0 24 24', ...S, className };
  switch (name) {
    // Navigation & UI
    case 'menu':    return <svg {...p}><path d="M3 12h18M3 6h18M3 18h18"/></svg>;
    case 'close':   return <svg {...p} strokeWidth="2"><path d="M18 6L6 18M6 6l12 12"/></svg>;
    case 'chevron-right': return <svg {...p}><path d="M9 18l6-6-6-6"/></svg>;
    case 'chevron-left': return <svg {...p}><path d="M15 18l-6-6 6-6"/></svg>;
    case 'chevron-down': return <svg {...p}><path d="M6 9l6 6 6-6"/></svg>;
    case 'chevron-up': return <svg {...p}><path d="M18 15l-6-6-6 6"/></svg>;
    case 'arrow-left': return <svg {...p}><path d="M19 12H5M12 5l-7 7 7 7"/></svg>;
    case 'arrow-right': return <svg {...p}><path d="M5 12h14M12 5l7 7-7 7"/></svg>;
    case 'external-link': return <svg {...p}><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6M15 3h6v6M10 14L21 3"/></svg>;
    case 'search':  return <svg {...p}><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/></svg>;
    case 'filter':  return <svg {...p}><path d="M3 5h18M7 12h10M10 19h4"/></svg>;
    case 'more':    return <svg {...p}><circle cx="12" cy="5" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="12" cy="19" r="1"/></svg>;
    case 'settings': return <svg {...p}><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>;
    case 'home':    return <svg {...p}><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>;

    // Medical
    case 'stethoscope': return <svg {...p}><path d="M5 4h2a1 1 0 0 1 1 1v6a6 6 0 0 0 12 0V5a1 1 0 0 1 1-1h2"/><path d="M7 4a1 1 0 0 0-2 0v2a1 1 0 0 0 2 0V4zM17 4a1 1 0 0 0-2 0v2a1 1 0 0 0 2 0V4z"/><circle cx="17" cy="17" r="3"/></svg>;
    case 'heart-pulse': return <svg {...p}><path d="M21 12.79A9 9 0 1 1 9.21 3 7 7 0 0 0 12 9v4"/><path d="M23 3H13M13 3v10"/></svg>;
    case 'pill':      return <svg {...p}><path d="M10.5 20.5 10 21H5a2 2 0 0 1-2-2v-3a4 4 0 0 1 4-4h4.5"/><path d="M8.5 10.5 16 3a4 4 0 0 1 6 6l-7.5 7.5"/><path d="M8.5 10.5 3 16a4 4 0 0 0 6 6l7.5-7.5"/></svg>;
    case 'syringe':   return <svg {...p}><path d="m18 2-6 6a4 4 0 0 1-2.75 1.53l-1.54.77a4 4 0 0 0-5.17 0L3 10"/><path d="m6 14 1.5-1.5"/><path d="m14 6 4 4"/><path d="m8 18 6-6"/></svg>;
    case 'bandage':   return <svg {...p}><path d="M10 17H5.22a2 2 0 0 1-1.79-2.89l9.34-9.34a2 2 0 0 1 2.83 0l3.54 3.54a2 2 0 0 1 0 2.82L12.89 19H10"/><path d="M14 14l-2 2"/></svg>;
    case 'microscope': return <svg {...p}><path d="M6 18h12"/><path d="M10 18V6a2 2 0 0 1 4 0v12"/><path d="M4 14h16"/><path d="M9 6V4a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2"/></svg>;
    case 'dna':       return <svg {...p}><path d="M12 2a2 2 0 0 1 2 2c0 .74-.4 1.82-1 2.44A10 10 0 0 1 12 16a10 10 0 0 1-1-3.56c-.6-.62-1-1.7-1-2.44a2 2 0 0 1 2-2z"/><path d="M8 14a2 2 0 1 1 4 0 2 2 0 1 1-4 0z"/><path d="M16 8a2 2 0 1 1-4 0 2 2 0 1 1 4 0z"/><path d="M8 4a2 2 0 1 1 4 0 2 2 0 1 1-4 0z"/></svg>;

    // People & Roles
    case 'user':      return <svg {...p}><circle cx="12" cy="8" r="3.5"/><path d="M5 20c0-3.5 3-6 7-6s7 2.5 7 6"/></svg>;
    case 'users':     return <svg {...p}><circle cx="9" cy="8" r="3"/><path d="M3 20c0-3 2.6-5 6-5s6 2 6 5"/><path d="M16 5.5a3 3 0 0 1 0 5.8M21 20c0-2.4-1.5-4.2-4-4.8"/></svg>;
    case 'user-plus': return <svg {...p}><circle cx="12" cy="8" r="3.5"/><path d="M5 20c0-3.5 3-6 7-6s7 2.5 7 6"/><path d="M19 14v6M16 17h6"/></svg>;
    case 'user-check': return <svg {...p}><circle cx="12" cy="8" r="3.5"/><path d="M5 20c0-3.5 3-6 7-6s7 2.5 7 6"/><path d="M16 11l2 2 4-4"/></svg>;
    case 'user-x':    return <svg {...p}><circle cx="12" cy="8" r="3.5"/><path d="M5 20c0-3.5 3-6 7-6s7 2.5 7 6"/><path d="M17 10l-4 4M13 10l4 4"/></svg>;
    case 'shield':    return <svg {...p}><path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6z"/><path d="M9.5 12l2 2 3.5-4"/></svg>;
    case 'shield-check': return <svg {...p}><path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6z"/><path d="M9 12l2 2 4-4"/></svg>;
    case 'graduation-cap': return <svg {...p}><path d="M21 21V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v13"/><path d="M15 14l-5 5 5 5"/><path d="M9 14l6 6"/></svg>;
    case 'id-card':   return <svg {...p}><rect x="2" y="5" width="20" height="14" rx="2"/><path d="M6 17h12"/><path d="M6 13h9"/><path d="M10 5v2"/></svg>;

    // Communication
    case 'chat':      return <svg {...p}><path d="M4 5h16v11H9l-4 3.5V16H4z"/></svg>;
    case 'message-square': return <svg {...p}><rect x="2" y="2" width="20" height="20" rx="2"/><path d="M8 12h8M8 16h5"/></svg>;
    case 'mail':      return <svg {...p}><rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/></svg>;
    case 'phone':     return <svg {...p}><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07A19.5 19.5 0 0 1 4.69 13.6 19.79 19.79 0 0 1 1.6 5a2 2 0 0 1 1.99-2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L7.91 10.09a16 16 0 0 0 6 6l.92-.92a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 17.5z"/></svg>;
    case 'video':     return <svg {...p}><polygon points="23 7 16 12 23 17 23 7"/><rect x="1" y="5" width="15" height="14" rx="2"/></svg>;
    case 'mic':       return <svg {...p}><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="22"/></svg>;
    case 'mic-off':   return <svg {...p}><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="1" y1="1" x2="23" y2="23"/></svg>;
    case 'send':      return <svg {...p}><path d="M4 12l16-7-7 16-2-6-7-3z"/></svg>;
    case 'bell':      return <svg {...p}><path d="M6 9a6 6 0 0 1 12 0c0 5 2 6 2 6H4s2-1 2-6"/><path d="M10 19a2 2 0 0 0 4 0"/></svg>;
    case 'bell-off':  return <svg {...p}><path d="M6 9a6 6 0 0 1 12 0c0 5 2 6 2 6H4s2-1 2-6"/><path d="M10 19a2 2 0 0 0 4 0"/><line x1="1" y1="1" x2="23" y2="23"/></svg>;

    // Time & Calendar
    case 'calendar':  return <svg {...p}><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M3 9h18M8 2v3M16 2v3"/></svg>;
    case 'clock':     return <svg {...p}><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></svg>;
    case 'calendar-check': return <svg {...p}><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M3 9h18M8 2v3M16 2v3M9 16l2 2 4-4"/></svg>;
    case 'calendar-x': return <svg {...p}><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M3 9h18M8 2v3M16 2v3M17 10l-4 4M13 10l4 4"/></svg>;

    // Location
    case 'map-pin':   return <svg {...p}><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>;
    case 'map-pin-off': return <svg {...p}><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/><line x1="1" y1="1" x2="23" y2="23"/></svg>;
    case 'globe':     return <svg {...p}><circle cx="12" cy="12" r="9"/><path d="M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>;
    case 'navigation': return <svg {...p}><polygon points="3 11 22 2 13 21 11 13 3 11"/></svg>;

    // Documents & Files
    case 'doc':       return <svg {...p}><path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5"/></svg>;
    case 'file-text': return <svg {...p}><path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><line x1="10" y1="9" x2="8" y2="9"/></svg>;
    case 'clipboard': return <svg {...p}><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M9 3v4M15 3v4"/></svg>;
    case 'clipboard-check': return <svg {...p}><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M9 3v4M15 3v4M9 11l2 2 4-4"/></svg>;
    case 'download':  return <svg {...p}><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/></svg>;
    case 'upload':    return <svg {...p}><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 3l-5 5-5-5M12 3v12"/></svg>;
    case 'print':     return <svg {...p}><polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/></svg>;
    case 'qr-code':   return <svg {...p}><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><path d="M21 16h-5a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h5a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2z"/></svg>;

    // AI & Tech
    case 'spark':     return <svg {...p}><path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5L18 18M18 6l-2.5 2.5M8.5 15.5L6 18"/><circle cx="12" cy="12" r="2.5"/></svg>;
    case 'bot':       return <svg {...p}><rect x="2" y="4" width="20" height="16" rx="2"/><path d="M6 8h12M6 12h12M6 16h8"/><path d="M10 4v-2M14 4v-2M10 20v2M14 20v2"/></svg>;
    case 'cpu':       return <svg {...p}><rect x="4" y="4" width="16" height="16" rx="2"/><path d="M4 12h16M12 4v16"/><path d="M8 8h8M8 12h8M8 16h8"/></svg>;
    case 'zap':       return <svg {...p}><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>;
    case 'brain':     return <svg {...p}><path d="M12 2a3 3 0 0 1 3 3v12a3 3 0 0 1-6 0V5a3 3 0 0 1 3-3z"/><path d="M9 10h6M9 14h6M9 18h6"/></svg>;
    case 'network':   return <svg {...p}><circle cx="12" cy="12" r="2"/><path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83"/></svg>;

    // Status & Feedback
    case 'check':     return <svg {...p} strokeWidth="2"><path d="M5 12l4 4L19 7"/></svg>;
    case 'check-circle': return <svg {...p}><circle cx="12" cy="12" r="10"/><path d="M9 12l2 2 4-4"/></svg>;
    case 'x':         return <svg {...p} strokeWidth="2"><path d="M18 6L6 18M6 6l12 12"/></svg>;
    case 'x-circle':  return <svg {...p}><circle cx="12" cy="12" r="10"/><path d="M15 9l-6 6M9 9l6 6"/></svg>;
    case 'alert-circle': return <svg {...p}><circle cx="12" cy="12" r="10"/><path d="M12 8v4M12 16h.01"/></svg>;
    case 'info':      return <svg {...p}><circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/></svg>;
    case 'alert-triangle': return <svg {...p}><path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><path d="M12 9v4M12 17h.01"/></svg>;
    case 'star':      return <svg {...p}><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>;
    case 'heart':     return <svg {...p}><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 1.5S7.5 3 5.5 3A5.5 5.5 0 0 0 3 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/></svg>;
    case 'thumbs-up': return <svg {...p}><path d="M14 9V5a3 3 0 0 0-3-3l-4 9v11h11.28a2 2 0 0 1 2 1.7l1.38 9a2 2 0 0 1-2 2.3H7a2 2 0 0 1-2-2v-7.28a2 2 0 0 0-2-1.7l-5-5a2 2 0 0 1 2-2.28z"/></svg>;

    // Finance & Commerce
    case 'wallet':    return <svg {...p}><rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 3l-4 4-4-4"/><circle cx="16" cy="14" r="1.5" fill="currentColor" stroke="none"/></svg>;
    case 'credit-card': return <svg {...p}><rect x="2" y="4" width="20" height="16" rx="2"/><path d="M2 8h20M2 12h20"/></svg>;
    case 'coin':      return <svg {...p}><circle cx="12" cy="12" r="10"/><path d="M12 6v12M6 12h12"/></svg>;
    case 'gift':      return <svg {...p}><path d="M20 12v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-7"/><path d="M12 7v10"/><path d="M15 4v7"/><path d="M9 4v7"/></svg>;

    // Media
    case 'image':     return <svg {...p}><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="M21 15l-5-5L5 17"/></svg>;
    case 'camera':    return <svg {...p}><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="12" r="4"/></svg>;
    case 'music':     return <svg {...p}><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>;

    // Actions
    case 'plus':      return <svg {...p} strokeWidth="2"><path d="M12 5v14M5 12h14"/></svg>;
    case 'minus':     return <svg {...p} strokeWidth="2"><path d="M5 12h14"/></svg>;
    case 'edit':      return <svg {...p}><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>;
    case 'trash':     return <svg {...p}><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>;
    case 'copy':      return <svg {...p}><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>;
    case 'link':      return <svg {...p}><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>;
    case 'share':     return <svg {...p}><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.59 13.51l1.42 1.42M15.41 10.49l1.42-1.42"/></svg>;
    case 'refresh':   return <svg {...p}><path d="M21 12a9 9 0 0 1-9 9c-2.52 0-4.93-1-6.74-2.74L3 8"/><path d="M3 3v5h5"/></svg>;
    case 'sync':      return <svg {...p}><path d="M12 3v7M21 12a9 9 0 0 1-9 9c-2.52 0-4.93-1-6.74-2.74L3 8"/><path d="M3 3v5h5M21 21v-7M3 12a9 9 0 0 1 9-9c2.52 0 4.93 1 6.74 2.74L21 16"/><path d="M21 21v-5h-5"/></svg>;
    case 'rotate-cw': return <svg {...p}><path d="M23 4v6h-6"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/></svg>;
    case 'rotate-ccw': return <svg {...p}><path d="M1 4v6h6"/><path d="M3.51 9a9 9 0 1 1 2.12-9.36L1 14"/></svg>;

    // Layout
    case 'layout':    return <svg {...p}><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M9 21V9"/></svg>;
    case 'grid':      return <svg {...p}><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>;
    case 'list':      return <svg {...p}><path d="M3 12h18M3 6h18M3 18h18"/></svg>;
    case 'columns':   return <svg {...p}><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M12 3v18"/></svg>;
    case 'rows':      return <svg {...p}><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 12h18"/></svg>;
    case 'maximize':  return <svg {...p}><path d="M8 3H5a2 2 0 0 0-2 2v3M21 8V5a2 2 0 0 0-2-2h-3M3 16v3a2 2 0 0 0 2 2h3M16 21h3a2 2 0 0 0 2-2v-3"/></svg>;
    case 'minimize':  return <svg {...p}><path d="M8 3H5a2 2 0 0 0-2 2v3M21 8V5a2 2 0 0 0-2-2h-3M3 16v3a2 2 0 0 0 2 2h3M16 21h3a2 2 0 0 0 2-2v-3"/><path d="M8 12h8"/></svg>;

    // Auth & Security
    case 'lock':      return <svg {...p}><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>;
    case 'unlock':    return <svg {...p}><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4M12 17v-5"/></svg>;
    case 'key':       return <svg {...p}><path d="M15.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L13.5 5.5a2.121 2.121 0 0 1 3 3z"/><circle cx="7.5" cy="15.5" r="2"/></svg>;
    case 'eye':       return <svg {...p}><path d="M1 12S5 5 12 5s11 7 11 7-4 7-11 7S1 12 1 12z"/><circle cx="12" cy="12" r="2.5"/></svg>;
    case 'eye-off':   return <svg {...p}><path d="M1 12S5 5 12 5s11 7 11 7-4 7-11 7S1 12 1 12z"/><path d="M9.88 9.88a3 3 0 1 0 4.24 4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>;
    case 'fingerprint': return <svg {...p}><path d="M12 3a6 6 0 0 1 6 6c0 1.53-.79 2.93-2 3.75"/><path d="M12 12a6 6 0 0 1-6 6c0 1.53.79 2.93 2 3.75"/><path d="M12 21a6 6 0 0 1-6-6c0-1.53-.79-2.93 2-3.75"/><path d="M12 12a6 6 0 0 1 6-6c0-1.53.79-2.93-2-3.75"/></svg>;

    // Language & Translation
    case 'languages': return <svg {...p}><path d="M5 8h14"/><path d="M5 12h14"/><path d="M5 16h14"/><path d="M3 4h18"/><path d="M12 20v-8"/></svg>;
    case 'translate': return <svg {...p}><path d="M4 14h16"/><path d="M8 4v16"/><path d="M16 4v16"/><path d="M12 20v-8"/></svg>;

    // Nature & Environment
    case 'leaf':      return <svg {...p}><path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 17 3.5a3.5 3.5 0 0 0-7 0c0 1.5 3.5 2 3.5 3.5 0 1.5-1.5 2-3.5 3.5"/></svg>;
    case 'tree':      return <svg {...p}><path d="M12 22c5.523 0 10-4.477 10-10S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10Z"/><path d="M12 16v6"/></svg>;
    case 'sun':       return <svg {...p}><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"/></svg>;
    case 'cloud':     return <svg {...p}><path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z"/></svg>;
    case 'droplet':   return <svg {...p}><path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"/></svg>;

    default: return null;
  }
};

export const initials = (name = '') =>
  name.replace(/^Dr\.?\s*/i, '').split(/\s+/).slice(0, 2).map((w) => w[0] || '').join('').toUpperCase();

const COLORS = [
  '#1B3A2F', '#2E7D32', '#3D5A4F', '#D4A843',
  '#B89030', '#C47600', '#0E7490', '#92400E',
];
export const colorFor = (key = '') =>
  COLORS[[...String(key)].reduce((a, c) => a + c.charCodeAt(0), 0) % COLORS.length];

// Center the painted circles inside their white gutters on the 3 × 2 sprite.
const accents = { azure: '#2679cb', gold: '#e29a19', teal: '#008575', coral: '#e15b46', plum: '#9a4a88', indigo: '#5259b7' };
const columns = { patient: 4, doctor: 50, doctor_pending: 50, admin: 95 };

export function Avatar({ name = '', size = 40, bg, className = '', role, gender, variant = 1, accent, src }) {
  const [failed, setFailed] = useState(null);
  const style = { width: size, height: size, flexShrink: 0, borderRadius: '50%' };
  if (Object.hasOwn(accents, accent)) {
    style.boxShadow = '0 0 0 2px white, 0 0 0 4px ' + accents[accent];
  }
  if (src && src !== failed) {
    return <img className={className} alt={name} src={src} onError={() => setFailed(src)}
      style={{ ...style, objectFit: 'cover', display: 'block' }} />;
  }
  const column = columns[role];
  const hasPortrait = Number.isInteger(column) && (gender === 'M' || gender === 'F');
  const background = hasPortrait
    ? `url("${sheets[variant - 1] || portraits}") ${column}% ${gender === 'F' ? 93 : 8}% / 350% 233.33% no-repeat`
    : bg || colorFor(name);
  return <span aria-hidden="true" className={`avatar ${className}`}
    style={{ ...style, background, color: '#fff', fontSize: Math.round(size * 0.35) }}>
    {!hasPortrait && initials(name)}
  </span>;
}

export const DoctorAvatar = ({ size = 56, ...props }) => <Avatar {...props} role="doctor" size={size} />;

export function PortraitPicker({ role, name, value = {}, onChange, disabled }) {
  const { avatar_gender: selected, avatar_variant: number = 1 } = value;
  return <fieldset className="portrait-picker" disabled={disabled}>
    <legend>Avatar du profil</legend>
    <button type="button" className="portrait-initials" aria-pressed={!selected}
      onClick={() => onChange({ avatar_gender: null, avatar_variant: 1 })}>
      <Avatar name={name || 'A B'} size={30} /> Initiales
    </button>
    {[['F', 'Femme'], ['M', 'Homme']].map(([gender, label]) =>
      <div className="portrait-group" key={gender}>
        <span>{label}</span>
        {[1, 2, 3, 4].map(variant =>
          <button key={variant} type="button" aria-label={label + ' ' + variant}
            aria-pressed={gender === selected && variant === number}
            onClick={() => onChange({ avatar_gender: gender, avatar_variant: variant })}>
            <Avatar role={role} gender={gender} variant={variant} size={54} />
          </button>)}
      </div>)}
  </fieldset>;
}

const CHIP_MAP = {
  active:      { class: 'chip-success', label: 'Actif' },
  in_progress: { class: 'chip-primary', label: 'En cours' },
  done:        { class: 'chip-success', label: 'Validé' },
  to_do:       { class: 'chip-warn', label: 'À faire' },
  stable:      { class: 'chip-success', label: 'Stable' },
  exam:        { class: 'chip-warn', label: 'Examen à faire' },
  trial:       { class: 'chip-warn', label: 'Essai' },
  expiring:    { class: 'chip-warn', label: 'Expire bientôt' },
  expired:     { class: 'chip-error', label: 'Expiré' },
  indexed:     { class: 'chip-success', label: 'Indexé' },
  pending:     { class: 'chip-primary', label: 'En attente' },
  review:      { class: 'chip-warn', label: 'À vérifier' },
  verified:    { class: 'chip-success', label: 'Vérifié' },
  unverified:  { class: 'chip-warn', label: 'Non vérifié' },
  available:   { class: 'chip-success', label: 'Disponible' },
  busy:        { class: 'chip-warn', label: 'Occupé' },
  offline:     { class: 'chip-default', label: 'Hors ligne' },
};

export const StatusChip = ({ value, label, className = '' }) => {
  const config = CHIP_MAP[value] || { class: 'chip-default', label: value };
  return (
    <span className={`chip ${config.class} ${className}`}>
      {label || config.label}
    </span>
  );
};

// Button component using design system classes
export const Button = ({
  children,
  variant = 'primary',
  size = 'base',
  className = '',
  disabled = false,
  loading = false,
  ...props
}) => {
  const baseClasses = 'btn';
  const variantClasses = {
    primary: 'btn-primary',
    secondary: 'btn-secondary',
    accent: 'btn-accent',
    ghost: 'btn-ghost',
  };
  const sizeClasses = {
    sm: 'btn-sm',
    base: '',
    lg: 'btn-lg',
  };

  return (
    <button
      className={`${baseClasses} ${variantClasses[variant]} ${sizeClasses[size]} ${className}`}
      disabled={disabled || loading}
      {...props}
    >
      {loading && <Icon name="refresh" size={16} className="animate-spin" />}
      {children}
    </button>
  );
};

// Input component using design system classes
export const Input = ({
  label,
  error,
  hint,
  id,
  className = '',
  as = 'input',
  children,
  ...props
}) => {
  const inputId = id || label?.toLowerCase().replace(/\s+/g, '-');
  const isSelect = as === 'select';

  return (
    <div className={`field ${className}`}>
      {label && <label htmlFor={inputId} className="field-label">{label}</label>}
      {isSelect ? (
        <select
          id={inputId}
          className={`field-input ${error ? 'error' : ''}`}
          aria-invalid={!!error}
          aria-describedby={error ? `${inputId}-error` : hint ? `${inputId}-hint` : undefined}
          {...props}
        >
          {children}
        </select>
      ) : (
        <input
          id={inputId}
          className={`field-input ${error ? 'error' : ''}`}
          aria-invalid={!!error}
          aria-describedby={error ? `${inputId}-error` : hint ? `${inputId}-hint` : undefined}
          {...props}
        />
      )}
      {error && <span id={`${inputId}-error`} className="field-error" role="alert">{error}</span>}
      {hint && !error && <span id={`${inputId}-hint`} className="field-hint">{hint}</span>}
    </div>
  );
};

// Card component using design system classes
export const Card = ({ children, className = '', ...props }) => (
  <div className={`card ${className}`} {...props}>
    {children}
  </div>
);

export const CardHeader = ({ children, className = '', ...props }) => (
  <div className={`card-header ${className}`} {...props}>
    {children}
  </div>
);

export const CardBody = ({ children, className = '', ...props }) => (
  <div className={`card-body ${className}`} {...props}>
    {children}
  </div>
);

export const CardFooter = ({ children, className = '', ...props }) => (
  <div className={`card-footer ${className}`} {...props}>
    {children}
  </div>
);

// KPI Card component
export const KPICard = ({ label, value, trend, icon, className = '' }) => (
  <div className={`kpi-card ${className}`}>
    {icon && <div className="kpi-icon">{icon}</div>}
    <div className="kpi-label">{label}</div>
    <div className="kpi-value">{value}</div>
    {trend && <div className={`kpi-trend ${trend.direction}`}>{trend.label}</div>}
  </div>
);

// Section header component
export const SectionHeader = ({ id, title, subtitle, action, className = '' }) => (
  <div className={`section-header ${className}`}>
    <div>
      <h2 id={id}>{title}</h2>
      {subtitle && <p className="sub">{subtitle}</p>}
    </div>
    {action && <div style={{ marginLeft: 'auto' }}>{action}</div>}
  </div>
);

// Search bar component
export const SearchBar = ({ placeholder = 'Rechercher…', value, onChange, className = '' }) => (
  <div className={`search-bar ${className}`}>
    <Icon name="search" size={20} className="search-icon" />
    <input
      type="search"
      placeholder={placeholder}
      value={value}
      onChange={onChange}
      aria-label={placeholder}
    />
  </div>
);

// Skeleton loader
export const Skeleton = ({ className = '', style = {}, ...props }) => (
  <div className={`skeleton ${className}`} style={style} {...props} />
);
