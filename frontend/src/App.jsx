import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth, dashboardPath } from './auth';
import { ToastProvider } from './components/Toast';
import Layout from './components/Layout';
import Landing from './pages/Landing';
const Dashboard = lazy(() => import('./pages/Dashboard'));
const Login = lazy(() => import('./pages/Login'));
const adminPage = name => lazy(() => import('./pages/Admin').then(module => ({ default: module[name] })));
const AdminDashboard = adminPage('AdminDashboard');
const Subscribers = adminPage('Subscribers');
const Users = adminPage('Users');
const Insurance = adminPage('Insurance');
const Patients = lazy(() => import('./pages/Patients'));
const PatientDetail = lazy(() => import('./pages/PatientDetail'));
const AIAssign = lazy(() => import('./pages/AIAssign'));
const Messages = lazy(() => import('./pages/Messages'));
const Ordonnances = lazy(() => import('./pages/Ordonnances'));
const MedicalDocs = lazy(() => import('./pages/MedicalDocs'));
const Subscription = lazy(() => import('./pages/Subscription'));
const Wallet = lazy(() => import('./pages/Wallet'));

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

export default function App() {
  return (
    <AuthProvider>
      <ToastProvider>
      <BrowserRouter>
        <Suspense fallback={<div className="center" role="status">Chargement…</div>}>
        <Routes>
          {/* Public site (Persuade mode) */}
          <Route path="/" element={<Landing />} />
          <Route path="/medecins" element={<DoctorDirectory />} />
          <Route path="/medecin/:slug" element={<DoctorProfile />} />
          <Route path="/verifier-medicament" element={<DrugVerification />} />
          <Route path="/je-suis-medecin" element={<DoctorSignup />} />
          <Route path="/comment-ca-marche" element={<HowItWorks />} />
          <Route path="/impact" element={<Impact />} />
          <Route path="/partenaires" element={<Partners />} />
          <Route path="/don" element={<Donate />} />
          <Route path="/blog" element={<Blog />} />
          <Route path="/blog/:slug" element={<BlogArticle />} />
          <Route path="/legal/:page" element={<Legal />} />

          {/* Auth */}
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Login register />} />
          {['patient', 'doctor', 'doctor_pending'].map(role => (
            <Route key={role} path={dashboardPath[role]} element={
              <Protected roles={[role]}><Dashboard /></Protected>
            } />
          ))}

          {/* Admin (legacy CareLink - keep for now) */}
          <Route path="/admin"              element={<Protected roles={['admin']}><AdminDashboard /></Protected>} />
          <Route path="/admin/subscribers"  element={<Protected roles={['admin']}><Subscribers /></Protected>} />
          <Route path="/admin/users"        element={<Protected roles={['admin']}><Users /></Protected>} />
          <Route path="/admin/insurance"    element={<Protected roles={['admin']}><Insurance /></Protected>} />
          <Route path="/admin/wallet"       element={<Protected roles={['admin']}><Wallet /></Protected>} />

          {/* Doctor (legacy CareLink - keep for now) */}
          <Route path="/patients"           element={<Protected roles={['doctor']}><Patients /></Protected>} />
          <Route path="/patients/:id"       element={<Protected roles={['doctor']}><PatientDetail /></Protected>} />
          <Route path="/ai"                 element={<Protected roles={['doctor']}><AIAssign /></Protected>} />
          <Route path="/messages"           element={<Protected roles={['doctor']}><Messages /></Protected>} />
          <Route path="/ordonnances"        element={<Protected roles={['doctor']}><Ordonnances /></Protected>} />
          <Route path="/documents"          element={<Protected roles={['doctor']}><MedicalDocs /></Protected>} />
          <Route path="/subscription"       element={<Protected roles={['doctor']}><Subscription /></Protected>} />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        </Suspense>
      </BrowserRouter>
      </ToastProvider>
    </AuthProvider>
  );
}
