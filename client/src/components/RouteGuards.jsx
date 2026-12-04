import { Navigate, Outlet } from 'react-router';
import { useAuth } from '../context/AuthContext.jsx';

const Splash = () => <div className="splash">Loading…</div>;

/** Pages that need a signed-in user. */
export function ProtectedRoute() {
  const { user, loading } = useAuth();
  if (loading) return <Splash />;
  return user ? <Outlet /> : <Navigate to="/login" replace />;
}

/** Login and signup: signed-in users go straight to the chat. */
export function PublicOnlyRoute() {
  const { user, loading } = useAuth();
  if (loading) return <Splash />;
  return user ? <Navigate to="/chat" replace /> : <Outlet />;
}
