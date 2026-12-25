import { Suspense, lazy, useState } from 'react';
import {
  Navigate,
  Outlet,
  createBrowserRouter,
  useLocation,
  useParams,
  useSearchParams,
} from 'react-router-dom';
import { AppLayout } from '../components/layout/AppLayout.jsx';
import { useAuth } from '../features/auth/AuthContext.jsx';
import { useIsLoggingIn } from '../features/auth/hooks.js';
import AuthLayout from '../features/auth/components/AuthLayout.jsx';
import { isDashboardLink, leaveAuthPageTo } from '../features/auth/lib/redirect.js';
import ForgotPasswordPage from '../features/auth/pages/ForgotPasswordPage.jsx';
import LoginPage from '../features/auth/pages/LoginPage.jsx';
import ResetPasswordPage from '../features/auth/pages/ResetPasswordPage.jsx';
import SignupPage from '../features/auth/pages/SignupPage.jsx';
import WelcomePage from '../features/auth/pages/WelcomePage.jsx';
import ActivityPage from '../features/activity/pages/ActivityPage.jsx';
import DashboardPage from '../features/dashboard/pages/DashboardPage.jsx';
import FriendsPage from '../features/friends/pages/FriendsPage.jsx';
import GroupDetailPage from '../features/groups/pages/GroupDetailPage.jsx';
import GroupsPage from '../features/groups/pages/GroupsPage.jsx';
import JoinGroupPage from '../features/groups/pages/JoinGroupPage.jsx';
import InsightsPage from '../features/insights/pages/InsightsPage.jsx';
import NotificationsPage from '../features/notifications/pages/NotificationsPage.jsx';
import SettingsPage from '../features/settings/pages/SettingsPage.jsx';
import CrashPage from './CrashPage.jsx';
import NoConnection from './NoConnection.jsx';
import NotFoundPage from './NotFoundPage.jsx';
import { PageLoading } from './PageLoading.jsx';

// The homepage is lazy-loaded: its 3D and animation libraries are only downloaded on /.
const LandingPage = lazy(() => import('../features/landing/pages/LandingPage.jsx'));
const LegalPage = lazy(() => import('../features/legal/LegalPage.jsx'));

/** Pages after login. Anyone logged out sees the homepage first, not the login form. */
function ProtectedRoute() {
  const { user, isLoading, error, retry } = useAuth();
  if (isLoading) return <PageLoading />;
  if (error) return <NoConnection error={error} retry={retry} />;
  if (!user) return <Navigate to="/" replace />;
  return <Outlet />;
}

/**
 * Login/signup pages. The form shows at once, also while the server is still waking up and we
 * don't know yet who is here. People who log in or sign up here go on to the app; people who were
 * already logged in and opened a shared link go to the homepage (see leaveAuthPageTo).
 */
function GuestRoute() {
  const { user, isLoading } = useAuth();
  const loggingIn = useIsLoggingIn();
  const [params] = useSearchParams();
  const { pathname, key } = useLocation();
  const [wasGuest, setWasGuest] = useState(false);
  const redirect = params.get('redirect');
  const openedDirectly = key === 'default'; // React Router's key for the first page opened

  if (!user && openedDirectly && isDashboardLink(redirect)) return <Navigate to="/" replace />;
  if (!wasGuest && (loggingIn || (!user && !isLoading))) setWasGuest(true);
  // Someone who sends the login form gets that account, even if an older login turns up meanwhile.
  if (!user || loggingIn) return <Outlet />;
  return (
    <Navigate
      to={leaveAuthPageTo({ justEntered: wasGuest, openedDirectly, pathname, redirect })}
      replace
    />
  );
}

/** Old addresses (/dashboard, /groups/…) keep working: emails and bookmarks still use them. */
function MovedTo({ to }) {
  const { search } = useLocation();
  const { groupId } = useParams();
  return <Navigate to={(groupId ? `${to}/${groupId}` : to) + search} replace />;
}

const legal = (page) => ({
  path: `/${page}`,
  element: (
    <Suspense fallback={<PageLoading />}>
      <LegalPage page={page} />
    </Suspense>
  ),
});

const pages = [
  {
    path: '/',
    element: (
      <Suspense fallback={<PageLoading />}>
        <LandingPage />
      </Suspense>
    ),
  },
  legal('privacy'),
  legal('terms'),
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
        path: '/app',
        element: <AppLayout />,
        children: [
          { index: true, element: <DashboardPage /> },
          { path: 'groups', element: <GroupsPage /> },
          { path: 'groups/:groupId', element: <GroupDetailPage /> },
          { path: 'groups/:groupId/settings', element: <GroupDetailPage /> },
          { path: 'friends/:friendId?', element: <FriendsPage /> },
          { path: 'activity', element: <ActivityPage /> },
          { path: 'insights', element: <InsightsPage /> },
          { path: 'notifications', element: <NotificationsPage /> },
          { path: 'profile', element: <SettingsPage /> },
          { path: '*', element: <NotFoundPage /> },
        ],
      },
    ],
  },
  { path: '/dashboard', element: <MovedTo to="/app" /> },
  { path: '/groups', element: <MovedTo to="/app/groups" /> },
  { path: '/groups/:groupId', element: <MovedTo to="/app/groups" /> },
  { path: '/activity', element: <MovedTo to="/app/activity" /> },
  { path: '/notifications', element: <MovedTo to="/app/notifications" /> },
  { path: '/insights', element: <MovedTo to="/app/insights" /> },
  { path: '/settings', element: <MovedTo to="/app/profile" /> },
  { path: '*', element: <Navigate to="/" replace /> },
];

export const router = createBrowserRouter([{ errorElement: <CrashPage />, children: pages }]);
