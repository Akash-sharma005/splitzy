import { Outlet, useLocation } from 'react-router-dom';
import { useHideDevtools } from '../../app/devtoolsVisibility.js';
import { useOnline } from '../../hooks/useOnline.js';
import { ExpenseDialog } from '../../features/expenses/components/ExpenseDialog.jsx';
import { GroupDialog } from '../../features/groups/components/GroupDialog.jsx';
import { ManageDialog } from '../../features/groups/components/ManageDialog.jsx';
import { RemindDialog } from '../../features/reminders/components/RemindDialog.jsx';
import { SettleDialog } from '../../features/settlements/components/SettleDialog.jsx';
import { NavLinks } from './NavLinks.jsx';
import { Sidebar } from './Sidebar.jsx';
import { Topbar } from './Topbar.jsx';
import '../../styles/app.css';

/** Frame around every page after login: side menu and top bar, or a bottom bar on phones. */
export function AppLayout() {
  useHideDevtools(); // its button sits on top of your profile
  const { pathname } = useLocation();
  const online = useOnline();
  // One friend opens on top of the Friends page, so that page must stay as it is.
  const page = pathname.startsWith('/app/friends') ? '/app/friends' : pathname;
  return (
    <div className="app-root sh">
      <Sidebar />
      <div className="sh-col">
        <Topbar />
        <div role="status">
          {!online && <p className="sh-offline">You’re offline. This may not be up to date.</p>}
        </div>
        <main key={page} className="sh-main">
          <Outlet />
        </main>
      </div>
      <NavLinks className="sh-tabs" />
      <GroupDialog />
      <ManageDialog />
      <ExpenseDialog />
      <SettleDialog />
      <RemindDialog />
    </div>
  );
}
