import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { PageLoader } from '../components/ui';

export function CustomerRoute({ children }) {
  const { customer, ready } = useAuth();
  const loc = useLocation();
  if (!ready) return <PageLoader />;
  return customer ? children : <Navigate to="/login" state={{ from: loc.pathname }} replace />;
}
export function AdminRoute({ children }) {
  const { admin, ready } = useAuth();
  if (!ready) return <PageLoader />;
  return admin ? children : <Navigate to="/admin/login" replace />;
}
// Redirect logged-in users away from login/register pages.
export function GuestRoute({ children }) {
  const { customer, ready } = useAuth();
  if (!ready) return <PageLoader />;
  return customer ? <Navigate to="/account" replace /> : children;
}
