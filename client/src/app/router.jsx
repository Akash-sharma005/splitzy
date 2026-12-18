import { Suspense, lazy } from 'react';
import { Navigate, Outlet, createBrowserRouter, useLocation } from 'react-router-dom';
import { AppLayout } from '../components/layout/AppLayout.jsx';
import { useAuth } from '../features/auth/AuthContext.jsx';
import LoginPage from '../features/auth/pages/LoginPage.jsx';
import SignupPage from '../features/auth/pages/SignupPage.jsx';
import ActivityPage from '../features/activity/pages/ActivityPage.jsx';
import DashboardPage from '../features/dashboard/pages/DashboardPage.jsx';
import GroupDetailPage from '../features/groups/pages/GroupDetailPage.jsx';
import GroupsPage from '../features/groups/pages/GroupsPage.jsx';
import JoinGroupPage from '../features/groups/pages/JoinGroupPage.jsx';
import InsightsPage from '../features/insights/pages/InsightsPage.jsx';
import NotificationsPage from '../features/notifications/pages/NotificationsPage.jsx';
import SettingsPage from '../features/settings/pages/SettingsPage.jsx';

// The homepage is lazy-loaded: its 3D and animation libraries are only downloaded on /.
const LandingPage = lazy(() => import('../features/landing/pages/LandingPage.jsx'));

function ProtectedRoute() {
  const { user, isLoading } = useAuth();
  const location = useLocation();
  if (isLoading) return <div className="page-loading">Loading…</div>;
  if (!user)
    return <Navigate to={`/login?next=${encodeURIComponent(location.pathname)}`} replace />;
  return <Outlet />;
}

/** Login/signup pages bounce logged-in users to the dashboard. */
function GuestRoute() {
  const { user, isLoading } = useAuth();
  if (isLoading) return null;
  return user ? <Navigate to="/dashboard" replace /> : <Outlet />;
}

export const router = createBrowserRouter([
  {
    path: '/',
    element: (
      <Suspense fallback={<div className="page-loading">Loading…</div>}>
        <LandingPage />
      </Suspense>
    ),
  },
  {
    element: <GuestRoute />,
    children: [
      { path: '/login', element: <LoginPage /> },
      { path: '/signup', element: <SignupPage /> },
    ],
  },
  { path: '/invite/:token', element: <JoinGroupPage /> }, // preview is public; joining needs login
  {
    element: <ProtectedRoute />,
    children: [
      {
        element: <AppLayout />,
        children: [
          { path: '/dashboard', element: <DashboardPage /> },
          { path: '/groups', element: <GroupsPage /> },
          { path: '/groups/:groupId', element: <GroupDetailPage /> },
          { path: '/activity', element: <ActivityPage /> },
          { path: '/notifications', element: <NotificationsPage /> },
          { path: '/insights', element: <InsightsPage /> },
          { path: '/settings', element: <SettingsPage /> },
        ],
      },
    ],
  },
  { path: '*', element: <Navigate to="/" replace /> },
]);
