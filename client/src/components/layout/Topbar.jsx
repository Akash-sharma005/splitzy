import { useState } from 'react';
import { Link } from 'react-router-dom';
import SplitzyLogo, { SplitzyMark } from '../../features/landing/components/SplitzyLogo.jsx';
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

      {/* Until groups are built nobody has one, so an expense has nowhere to go yet. */}
      <Modal
        open={asking}
        onClose={close}
        title="Create a group first"
        art={
          <div className="ui-modal-art">
            <SplitzyMark size={84} />
          </div>
        }
      >
        <p>Expenses live inside a group.</p>
        <Button to="/app/groups" onClick={close}>
          <Icon name="plus" size={20} />
          Create group
        </Button>
        <Button variant="ghost" onClick={close}>
          Not now
        </Button>
      </Modal>
    </header>
  );
}
