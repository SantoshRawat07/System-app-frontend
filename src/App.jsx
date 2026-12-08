import { lazy, Suspense, useEffect } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { useContent } from './context/ContentContext';
import { useLang } from './context/LangContext';
import PublicLayout from './layouts/PublicLayout';
import Home from './pages/Home';
import { ErrorState, PageLoader } from './components/ui';
import { AdminRoute, CustomerRoute, GuestRoute } from './routes/guards';

const CustomerLogin = lazy(() => import('./pages/CustomerLogin'));
const CustomerRegister = lazy(() => import('./pages/CustomerRegister'));
const ForgotPassword = lazy(() => import('./pages/ForgotPassword'));
const ResetPassword = lazy(() => import('./pages/ResetPassword'));
const CustomerDashboard = lazy(() => import('./pages/CustomerDashboard'));
const AdminLogin = lazy(() => import('./pages/admin/AdminLogin'));
const AdminLayout = lazy(() => import('./layouts/AdminLayout'));
const Overview = lazy(() => import('./pages/admin/Overview'));
const Members = lazy(() => import('./pages/admin/Members'));
const Customers = lazy(() => import('./pages/admin/Customers'));
const Services = lazy(() => import('./pages/admin/Services'));
const Objectives = lazy(() => import('./pages/admin/Objectives'));
const ContentEditor = lazy(() => import('./pages/admin/ContentEditor'));
const Messages = lazy(() => import('./pages/admin/Messages'));
const Settings = lazy(() => import('./pages/admin/Settings'));

function Scroll() {
  const { pathname } = useLocation();
  useEffect(() => { if (!window.location.hash) window.scrollTo({ top: 0, behavior: 'instant' }); }, [pathname]);
  return null;
}

export default function App() {
  const { content, error, refresh } = useContent();
  const { t } = useLang();
  // Fade out the logo splash (index.html) once the website content has arrived or failed.
  const settled = Boolean(content) || error;
  useEffect(() => {
    if (!settled) return;
    const el = document.getElementById('preloader');
    if (!el) return;
    const wait = setTimeout(() => el.classList.add('done'), Math.max(0, 700 - performance.now()));
    return () => clearTimeout(wait);
  }, [settled]);
  if (!content) return error ? <div className="mx-auto max-w-md pt-24"><ErrorState onRetry={refresh} message={t('common.errorGeneric')} /></div> : <PageLoader />;
  return (
    <Suspense fallback={<PageLoader />}>
      <Scroll />
      <Routes>
        <Route element={<PublicLayout />}>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<GuestRoute><CustomerLogin /></GuestRoute>} />
          <Route path="/register" element={<GuestRoute><CustomerRegister /></GuestRoute>} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/reset-password" element={<ResetPassword />} />
          <Route path="/account" element={<CustomerRoute><CustomerDashboard /></CustomerRoute>} />
        </Route>
        <Route path="/admin/login" element={<AdminLogin />} />
        <Route path="/admin" element={<AdminRoute><AdminLayout /></AdminRoute>}>
          <Route index element={<Overview />} />
          <Route path="members" element={<Members />} />
          <Route path="customers" element={<Customers />} />
          <Route path="services" element={<Services />} />
          <Route path="objectives" element={<Objectives />} />
          <Route path="content" element={<ContentEditor />} />
          <Route path="messages" element={<Messages />} />
          <Route path="settings" element={<Settings />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
}
