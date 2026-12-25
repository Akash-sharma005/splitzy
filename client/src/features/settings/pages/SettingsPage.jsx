import { lazy, useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Button } from '../../../components/ui/Button.jsx';
import { Card } from '../../../components/ui/Card.jsx';
import { Icon } from '../../../components/ui/Icon.jsx';
import { Modal } from '../../../components/ui/Modal.jsx';
import { Sky } from '../../../components/three/Sky.jsx';
import { useMediaQuery } from '../../../hooks/useMediaQuery.js';
import { useAuth } from '../../auth/AuthContext.jsx';
import { useLogout } from '../../auth/hooks.js';
import { authErrorMessage } from '../../auth/lib/errors.js';
import { AddPassword } from '../components/AddPassword.jsx';
import { BadgeStill } from '../components/BadgeStill.jsx';
import { Devices } from '../components/Devices.jsx';
import { PasswordForm } from '../components/PasswordForm.jsx';
import { PhotoEditor } from '../components/PhotoEditor.jsx';
import { SwitchRow } from '../components/SwitchRow.jsx';
import { TextForm } from '../components/TextForm.jsx';
import { useDevices } from '../hooks.js';

// three.js is only downloaded when the badge is actually shown.
const ProfileScene = lazy(() => import('../three/ProfileScene.jsx'));

/** Your details. Each one opens in a pop-up by address: ?edit=photo, name, upi, password, devices. */
export default function SettingsPage() {
  const { user } = useAuth();
  const [params, setParams] = useSearchParams();
  const edit = params.get('edit');
  const wide = useMediaQuery('(min-width: 860px)');
  const logout = useLogout();
  const { data: devices } = useDevices();
  const [copied, setCopied] = useState(false);
  const close = useCallback(() => setParams({}, { replace: true }), [setParams]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(user.upiId);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // Blocked by the browser: the ID can still be selected.
    }
  };
  if (!user) return null;
  const noPassword = user.hasPassword === false; // logs in with Google

  return (
    <>
      <title>Profile · Splitzy</title>
      <section className="gr-banner pf-hero">
        <Sky
          scene={ProfileScene}
          drawing={BadgeStill}
          look="badge"
          name={user.name}
          photoUrl={user.avatarUrl}
          upiId={user.upiId}
          x={wide ? 1.75 : 0}
          paused={Boolean(edit)}
        />
        <div className="gr-banner-copy pf-copy">
          <h1>{user.name}</h1>
          <p>{user.email}</p>
          <Button variant="frost" to="?edit=photo">
            <Icon name="camera" size={20} />
            {user.avatarUrl ? 'Change photo' : 'Add a photo'}
          </Button>
        </div>
      </section>

      <div className="pf-grid">
        <Card title="Get paid" className="pf-pay">
          {user.upiId ? (
            <>
              <div className="pf-upi">
                <span>
                  <small>Your UPI ID</small>
                  <b>{user.upiId}</b>
                </span>
                <button type="button" onClick={copy} aria-live="polite">
                  {copied ? 'Copied' : 'Copy'}
                </button>
              </div>
              <Button variant="soft" to="?edit=upi">
                Change
              </Button>
            </>
          ) : (
            <>
              <p>Add your UPI ID so friends can pay you.</p>
              <Button to="?edit=upi">Add UPI ID</Button>
            </>
          )}
        </Card>

        <Card title="Account" className="pf-account">
          <Row to="?edit=name" icon="friends" label="Name" value={user.name} />
          <Row icon="mail" label="Email" value={user.email} />
          <Row
            to="?edit=password"
            icon="lock"
            label="Password"
            value={noPassword ? 'Add' : 'Change'}
          />
          <SwitchRow
            icon="bell"
            label="Email reminders"
            hint="When you owe a friend"
            field="emailReminders"
            on={user.emailReminders}
          />
          <Row
            to="?edit=devices"
            icon="laptop"
            label="Devices"
            value={devices && `${devices.length} logged in`}
          />
          <button
            type="button"
            className="pf-row out"
            onClick={() => logout.mutate()}
            disabled={logout.isPending}
          >
            <span className="pf-tile">
              <Icon name="logout" />
            </span>
            <b>{logout.isPending ? 'Logging out…' : 'Log out'}</b>
          </button>
          {logout.error && (
            <p className="gr-error" role="alert">
              {authErrorMessage(logout.error)}
            </p>
          )}
        </Card>
      </div>

      <IslandModal kind="photo" title="Your photo" {...{ edit, close, user }}>
        {(setLive) => <PhotoEditor user={user} onDone={close} onPreview={setLive} />}
      </IslandModal>
      <IslandModal kind="upi" title="Your UPI ID" {...{ edit, close, user }}>
        {(setLive) => (
          <TextForm
            field="upiId"
            aria-label="UPI ID"
            hint="Find it in Google Pay, PhonePe or Paytm."
            placeholder="name@okaxis"
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            value={user.upiId}
            emptyError="Enter your UPI ID"
            onType={setLive}
            onDone={close}
          />
        )}
      </IslandModal>
      <IslandModal
        kind="password"
        title={noPassword ? 'Add a password' : 'Change password'}
        doneTitle="Password changed"
        {...{ edit, close, user }}
      >
        {(setDone, done) =>
          noPassword ? (
            <AddPassword email={user.email} onClose={close} />
          ) : (
            <PasswordForm done={Boolean(done)} onDone={() => setDone(true)} onClose={close} />
          )
        }
      </IslandModal>
      <Modal open={edit === 'name'} onClose={() => edit === 'name' && close()} title="Your name">
        <TextForm
          field="name"
          aria-label="Your name"
          autoComplete="name"
          maxLength={80}
          value={user.name}
          emptyError="Enter your name"
          onDone={close}
        />
      </Modal>
      <Modal
        open={edit === 'devices'}
        onClose={() => edit === 'devices' && close()}
        title="Your devices"
      >
        <Devices />
      </Modal>
    </>
  );
}

function Row({ to, icon, label, value }) {
  const inside = (
    <>
      <span className="pf-tile">
        <Icon name={icon} />
      </span>
      <b>{label}</b>
      <span className="pf-value">{value}</span>
      {to && <Icon name="next" size={18} />}
    </>
  );
  return to ? (
    <Link to={to} className="pf-row">
      {inside}
    </Link>
  ) : (
    <div className="pf-row">{inside}</div>
  );
}

/** Pop-up with your island beside the form. What you type or pick shows on the island at once. */
function IslandModal({ kind, edit, close, user, title, doneTitle, children }) {
  const open = edit === kind;
  const [live, setLive] = useState(null);
  useEffect(() => {
    if (!open) setLive(null);
  }, [open]);
  const scene = {
    photo: { show: 'photo', photoUrl: live ?? user.avatarUrl },
    upi: { show: 'upi', upiId: live ?? user.upiId },
    password: { show: 'lock', locked: Boolean(live) },
  }[kind];
  return (
    <Modal
      open={open}
      onClose={() => open && close()}
      className="gr-modal pf-modal"
      title={live && doneTitle ? doneTitle : title}
      art={
        <Sky scene={ProfileScene} drawing={BadgeStill} look="badge" name={user.name} {...scene} />
      }
    >
      {children(setLive, live)}
    </Modal>
  );
}
