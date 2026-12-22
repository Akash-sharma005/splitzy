import { useState } from 'react';
import { Link } from 'react-router-dom';
import SplitzyLogo, { SplitzyMark } from '../../features/landing/components/SplitzyLogo.jsx';
import { useGroups } from '../../features/groups/hooks.js';
import { NotificationBell } from '../../features/notifications/components/NotificationBell.jsx';
import { Button } from '../ui/Button.jsx';
import { Icon } from '../ui/Icon.jsx';
import { Modal } from '../ui/Modal.jsx';
import { ProfileMenu } from './ProfileMenu.jsx';

const today = () =>
  new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' });

// Search joins this bar once there are groups and expenses to find.
export function Topbar() {
  const [asking, setAsking] = useState(false);
  const { data: groups } = useGroups();
  const hasGroup = groups?.length > 0;
  const close = () => setAsking(false);
  return (
    <header className="sh-top">
      <Link to="/app" className="sh-top-logo" aria-label="Splitzy dashboard">
        <SplitzyLogo size={30} />
      </Link>
      <span className="sh-date">{today()}</span>
      <NotificationBell />
      <Button className="sh-add" onClick={() => setAsking(true)} aria-label="Add expense">
        <Icon name="plus" size={20} />
        <span>Add expense</span>
      </Button>
      <div className="sh-top-me">
        <ProfileMenu />
      </div>

      {/* Expenses aren't built yet. When they are, this opens the "Add expense" form. */}
      <Modal
        open={asking}
        onClose={close}
        title={hasGroup ? 'Coming soon' : 'Create a group first'}
        art={
          <div className="ui-modal-art">
            <SplitzyMark size={84} />
          </div>
        }
      >
        {hasGroup ? (
          <>
            <p>Adding expenses is the next thing we’re building.</p>
            <Button onClick={close}>Got it</Button>
          </>
        ) : (
          <>
            <p>Expenses live inside a group.</p>
            <Button to="?new" onClick={close}>
              <Icon name="plus" size={20} />
              Create group
            </Button>
            <Button variant="ghost" onClick={close}>
              Not now
            </Button>
          </>
        )}
      </Modal>
    </header>
  );
}
