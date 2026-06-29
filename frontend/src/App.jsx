import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './auth';
import { ToastProvider } from './components/Toast';
import Layout from './components/Layout';
import Login from './pages/Login';
import Landing from './pages/Landing';
import { AdminDashboard, Subscribers, Users, Insurance } from './pages/Admin';
import Patients from './pages/Patients';
import PatientDetail from './pages/PatientDetail';
import AIAssign from './pages/AIAssign';
import Messages from './pages/Messages';
import Ordonnances from './pages/Ordonnances';
import MedicalDocs from './pages/MedicalDocs';
import Subscription from './pages/Subscription';
import Wallet from './pages/Wallet';

function Protected({ children, role }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="center">Chargement…</div>;
  if (!user) return <Navigate to="/login" replace />;
  if (role && user.role !== role) return <Navigate to={user.role === 'admin' ? '/admin' : '/patients'} replace />;
  return <Layout>{children}</Layout>;
}

function Home() {
  const { user, loading } = useAuth();
  if (loading) return <div className="center">Chargement…</div>;
  if (!user) return <Landing />;
  return <Navigate to={user.role === 'admin' ? '/admin' : '/patients'} replace />;
}

export default function App() {
  return (
    <AuthProvider>
      <ToastProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/" element={<Home />} />

          {/* Admin */}
          <Route path="/admin"              element={<Protected role="admin"><AdminDashboard /></Protected>} />
          <Route path="/admin/subscribers"  element={<Protected role="admin"><Subscribers /></Protected>} />
          <Route path="/admin/users"        element={<Protected role="admin"><Users /></Protected>} />
          <Route path="/admin/insurance"    element={<Protected role="admin"><Insurance /></Protected>} />
          <Route path="/admin/wallet"       element={<Protected role="admin"><Wallet /></Protected>} />

          {/* Doctor */}
          <Route path="/patients"           element={<Protected role="doctor"><Patients /></Protected>} />
          <Route path="/patients/:id"       element={<Protected role="doctor"><PatientDetail /></Protected>} />
          <Route path="/ai"                 element={<Protected role="doctor"><AIAssign /></Protected>} />
          <Route path="/messages"           element={<Protected role="doctor"><Messages /></Protected>} />
          <Route path="/ordonnances"        element={<Protected role="doctor"><Ordonnances /></Protected>} />
          <Route path="/documents"          element={<Protected role="doctor"><MedicalDocs /></Protected>} />
          <Route path="/subscription"       element={<Protected role="doctor"><Subscription /></Protected>} />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
      </ToastProvider>
    </AuthProvider>
  );
}
