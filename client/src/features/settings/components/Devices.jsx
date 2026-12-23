import { Button } from '../../../components/ui/Button.jsx';
import { Icon } from '../../../components/ui/Icon.jsx';
import { useLogoutAll } from '../../auth/hooks.js';
import { authErrorMessage } from '../../auth/lib/errors.js';
import { useDevices } from '../hooks.js';
import { lastActive } from '../lib/devices.js';

/** Where you are logged in. */
export function Devices() {
  const { data: devices, error } = useDevices();
  const logoutAll = useLogoutAll();
  const problem = logoutAll.error ?? (!devices && error);
  return (
    <>
      {devices ? (
        <ul className="pf-devices">
          {devices.map((d) => (
            <li key={d.id}>
              <span className="pf-tile">
                <Icon name={d.isPhone ? 'phone' : 'laptop'} />
              </span>
              <span>
                <b>{d.name}</b>
                <small>{d.isCurrent ? 'This device' : lastActive(d.lastActiveAt)}</small>
              </span>
              {d.isCurrent && <i aria-hidden="true" />}
            </li>
          ))}
        </ul>
      ) : (
        !error && <p role="status">Loading…</p>
      )}
      {problem && (
        <p className="gr-error" role="alert">
          {authErrorMessage(problem)}
        </p>
      )}
      <Button variant="danger" loading={logoutAll.isPending} onClick={() => logoutAll.mutate()}>
        Log out everywhere
      </Button>
    </>
  );
}
