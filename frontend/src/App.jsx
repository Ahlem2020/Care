import { lazy, Suspense, useLayoutEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth, dashboardPath } from './auth';
import { ToastProvider } from './components/Toast';
import Layout from './components/Layout';
import { ContactsContext, useContacts } from './components/useContacts';
import Landing from './pages/Landing';
const Dashboard = lazy(() => import('./pages/Dashboard'));
const Login = lazy(() => import('./pages/Login'));
const Users = lazy(() => import('./pages/Admin').then(module => ({ default: module.Users })));
const Patients = lazy(() => import('./pages/Patients'));
const PatientDetail = lazy(() => import('./pages/PatientDetail'));
const AIAssign = lazy(() => import('./pages/AIAssign'));
const Agenda = lazy(() => import('./pages/Agenda'));
const Contacts = lazy(() => import('./pages/Contacts'));
const Messages = lazy(() => import('./pages/Messages'));
const Ordonnances = lazy(() => import('./pages/Ordonnances'));
const MedicalDocs = lazy(() => import('./pages/MedicalDocs'));

// New Med'in Africa pages
const DoctorDirectory = lazy(() => import('./pages/DoctorDirectory'));
const DoctorProfile = lazy(() => import('./pages/DoctorProfile'));
const DrugVerification = lazy(() => import('./pages/DrugVerification'));
const DoctorSignup = lazy(() => import('./pages/DoctorSignup'));
const HowItWorks = lazy(() => import('./pages/HowItWorks'));
const Impact = lazy(() => import('./pages/Impact'));
const Partners = lazy(() => import('./pages/Partners'));
const Donate = lazy(() => import('./pages/Donate'));
const Blog = lazy(() => import('./pages/Blog'));
const BlogArticle = lazy(() => import('./pages/BlogArticle'));
const Legal = lazy(() => import('./pages/Legal'));

function Protected({ children, roles }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="center">Chargement…</div>;
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to={dashboardPath[user.role] || '/login'} replace />;
  return <Layout>{children}</Layout>;
}

function PageScroll() {
  const { pathname, hash } = useLocation();
  useLayoutEffect(() => {
    if (!hash) window.scrollTo(0, 0);
    else if (pathname === '/') document.getElementById(hash.slice(1))?.scrollIntoView();
  }, [pathname, hash]);
  return null;
}

function ContactNotifications({ children }) {
  const { user } = useAuth();
  const contacts = useContacts(user);
  return <ContactsContext.Provider value={contacts}>{children}</ContactsContext.Provider>;
}

export default function App() {
  return (
    <AuthProvider>
      <ToastProvider>
      <ContactNotifications>
      <BrowserRouter>
        <Suspense fallback={<div className="center" role="status">Chargement…</div>}>
        <PageScroll />
        <Routes>
          {/* Public site (Persuade mode) */}
          <Route path="/" element={<Landing />} />
          <Route path="/medecins" element={<DoctorDirectory />} />
          <Route path="/medecin/:slug" element={<DoctorProfile />} />
          <Route path="/verifier-medicament" element={<DrugVerification />} />
          <Route path="/je-suis-medecin" element={<DoctorSignup />} />
          <Route path="/comment-ca-marche" element={<HowItWorks />} />
          <Route path="/partenaires" element={<Partners />} />
          <Route path="/don" element={<Donate />} />
          <Route path="/blog" element={<Blog />} />
          <Route path="/blog/:slug" element={<BlogArticle />} />
          <Route path="/legal/:page" element={<Legal />} />

          {/* Auth */}
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Login key="register" register />} />
          {['patient', 'doctor', 'doctor_pending', 'admin'].map(role => (
            <Route key={role} path={dashboardPath[role]} element={
              <Protected roles={[role]}><Dashboard /></Protected>
            } />
          ))}

          {/* Platform back-office */}
          <Route path="/admin/users"        element={<Protected roles={['admin']}><Users /></Protected>} />
          <Route path="/impact"             element={<Protected roles={['admin']}><Impact /></Protected>} />

          {/* Doctor workspace */}
          <Route path="/patients"           element={<Protected roles={['doctor']}><Patients /></Protected>} />
          <Route path="/patients/:id"       element={<Protected roles={['doctor']}><PatientDetail /></Protected>} />
          <Route path="/ai"                 element={<Protected roles={['doctor']}><AIAssign /></Protected>} />
          <Route path="/agenda" element={<Protected roles={['doctor','patient']}><Agenda /></Protected>} />
          <Route path="/contacts"  element={<Protected roles={['doctor', 'patient']}><Contacts /></Protected>} />
          <Route path="/messages"            element={<Protected roles={['doctor']}><Messages /></Protected>} />
          <Route path="/ordonnances"        element={<Protected roles={['doctor']}><Ordonnances /></Protected>} />
          <Route path="/documents"          element={<Protected roles={['doctor']}><MedicalDocs /></Protected>} />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        </Suspense>
      </BrowserRouter>
      </ContactNotifications>
      </ToastProvider>
    </AuthProvider>
  );
}
