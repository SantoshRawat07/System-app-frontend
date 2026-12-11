import { lazy, Suspense, useEffect } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { useContent } from './context/ContentContext';
import { useLang } from './context/LangContext';
import PublicLayout from './layouts/PublicLayout';
import Home from './pages/Home';
import { ErrorState, PageLoader } from './components/ui';
import { AdminRoute, CustomerRoute, GuestRoute, MemberRoute, StaffRoute } from './routes/guards';

const CustomerLogin = lazy(() => import('./pages/CustomerLogin'));
const CustomerRegister = lazy(() => import('./pages/CustomerRegister'));
const ForgotPassword = lazy(() => import('./pages/ForgotPassword'));
const ResetPassword = lazy(() => import('./pages/ResetPassword'));
const CustomerDashboard = lazy(() => import('./pages/CustomerDashboard'));
const CustomerLayout = lazy(() => import('./layouts/CustomerLayout'));
const CustomerCalculator = lazy(() => import('./pages/customer/Calculator'));
const Market = lazy(() => import('./pages/Market'));
const AdminMarket = lazy(() => import('./pages/admin/Market'));
const AdminOrders = lazy(() => import('./pages/admin/Orders'));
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
const AdminStaff = lazy(() => import('./pages/admin/Staff'));
const Purchases = lazy(() => import('./pages/admin/Purchases'));
const Bonus = lazy(() => import('./pages/admin/Bonus'));
const MemberLogin = lazy(() => import('./pages/member/MemberLogin'));
const MemberLayout = lazy(() => import('./layouts/MemberLayout'));
const MemberOverview = lazy(() => import('./pages/member/Overview'));
const MyMembers = lazy(() => import('./pages/member/MyMembers'));
const MemberSavings = lazy(() => import('./pages/member/Savings'));
const MemberCalculator = lazy(() => import('./pages/member/Calculator'));
const MemberInvestors = lazy(() => import('./pages/member/Investors'));
const MemberProfile = lazy(() => import('./pages/member/Profile'));
const AdminMemberBonus = lazy(() => import('./pages/admin/MemberBonus'));
const AdminMemberSavings = lazy(() => import('./pages/admin/MemberSavings'));
const AdminExpenses = lazy(() => import('./pages/admin/Expenses'));
const AdminInvestors = lazy(() => import('./pages/admin/Investors'));
const StaffLogin = lazy(() => import('./pages/staff/StaffLogin'));
const StaffDashboard = lazy(() => import('./pages/staff/StaffDashboard'));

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
          <Route path="/market" element={<Market />} />
          <Route path="/login" element={<GuestRoute><CustomerLogin /></GuestRoute>} />
          <Route path="/register" element={<GuestRoute><CustomerRegister /></GuestRoute>} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/reset-password" element={<ResetPassword />} />
        </Route>
        <Route path="/account" element={<CustomerRoute><CustomerLayout /></CustomerRoute>}>
          <Route index element={<CustomerDashboard />} />
          <Route path="orders" element={<CustomerDashboard section="orders" />} />
          <Route path="bonus" element={<CustomerDashboard section="bonus" />} />
          <Route path="referrals" element={<CustomerDashboard section="referrals" />} />
          <Route path="calculator" element={<CustomerCalculator />} />
          <Route path="profile" element={<CustomerDashboard section="profile" />} />
        </Route>
        <Route path="/member/login" element={<MemberLogin />} />
        <Route path="/member" element={<MemberRoute><MemberLayout /></MemberRoute>}>
          <Route index element={<MemberOverview />} />
          <Route path="members" element={<MyMembers />} />
          <Route path="savings" element={<MemberSavings />} />
          <Route path="calculator" element={<MemberCalculator />} />
          <Route path="investors" element={<MemberInvestors />} />
          <Route path="profile" element={<MemberProfile />} />
        </Route>
        <Route path="/staff/login" element={<StaffLogin />} />
        <Route path="/staff" element={<StaffRoute><StaffDashboard /></StaffRoute>} />
        <Route path="/admin/login" element={<AdminLogin />} />
        <Route path="/admin" element={<AdminRoute><AdminLayout /></AdminRoute>}>
          <Route index element={<Overview />} />
          <Route path="members" element={<Members />} />
          <Route path="customers" element={<Customers />} />
          <Route path="purchases" element={<Purchases />} />
          <Route path="bonus" element={<Bonus />} />
          <Route path="member-bonus" element={<AdminMemberBonus />} />
          <Route path="member-savings" element={<AdminMemberSavings />} />
          <Route path="expenses" element={<AdminExpenses />} />
          <Route path="market" element={<AdminMarket />} />
          <Route path="orders" element={<AdminOrders />} />
          <Route path="investors" element={<AdminInvestors />} />
          <Route path="staff" element={<AdminStaff />} />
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
