import { Suspense, lazy } from 'react';
import {
  Navigate,
  Outlet,
  createBrowserRouter,
  useLocation,
  useSearchParams,
} from 'react-router-dom';
import { AppLayout } from '../components/layout/AppLayout.jsx';
import { useAuth } from '../features/auth/AuthContext.jsx';
import AuthLayout from '../features/auth/components/AuthLayout.jsx';
import { safeRedirect } from '../features/auth/lib/redirect.js';
import ForgotPasswordPage from '../features/auth/pages/ForgotPasswordPage.jsx';
import LoginPage from '../features/auth/pages/LoginPage.jsx';
import ResetPasswordPage from '../features/auth/pages/ResetPasswordPage.jsx';
import SignupPage from '../features/auth/pages/SignupPage.jsx';
import WelcomePage from '../features/auth/pages/WelcomePage.jsx';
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
    return (
      <Navigate
        to={`/login?redirect=${encodeURIComponent(location.pathname + location.search)}`}
        replace
      />
    );
  return <Outlet />;
}

/**
 * Login/signup pages send logged-in users on: to ?redirect (a Splitzy page) if there is one,
 * else new accounts (from /signup) to the welcome steps and everyone else to the dashboard.
 */
function GuestRoute() {
  const { user, isLoading } = useAuth();
  const [params] = useSearchParams();
  const { pathname } = useLocation();
  if (isLoading) return null;
  if (!user) return <Outlet />;
  const redirect = params.get('redirect');
  const to = !redirect && pathname === '/signup' ? '/welcome' : safeRedirect(redirect);
  return <Navigate to={to} replace />;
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
      {
        element: <AuthLayout />,
        children: [
          { path: '/login', element: <LoginPage /> },
          { path: '/signup', element: <SignupPage /> },
          { path: '/forgot-password', element: <ForgotPasswordPage /> },
        ],
      },
    ],
  },
  // Reset links work whether or not someone is logged in on this browser.
  {
    element: <AuthLayout />,
    children: [{ path: '/reset-password/:token', element: <ResetPasswordPage /> }],
  },
  { path: '/invite/:token', element: <JoinGroupPage /> }, // preview is public; joining needs login
  {
    element: <ProtectedRoute />,
    children: [
      { element: <AuthLayout />, children: [{ path: '/welcome', element: <WelcomePage /> }] },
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
